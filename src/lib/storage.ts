import type { StorageFeeStrategy, StorageFeeTier } from "@prisma/client";
import { prisma } from "./prisma";

export type StrategyWithTiers = StorageFeeStrategy & { tiers: StorageFeeTier[] };

export function skuVolumeM3(sku: {
  lengthCm?: number | null;
  widthCm?: number | null;
  heightCm?: number | null;
}): number | null {
  if (
    sku.lengthCm == null ||
    sku.widthCm == null ||
    sku.heightCm == null ||
    sku.lengthCm <= 0 ||
    sku.widthCm <= 0 ||
    sku.heightCm <= 0
  ) {
    return null;
  }
  return (sku.lengthCm * sku.widthCm * sku.heightCm) / 1_000_000;
}

export function roundVolume(volume: number, mode: string): number {
  if (mode === "ceil_0_01") return Math.ceil(volume * 100) / 100;
  if (mode === "ceil_0_001") return Math.ceil(volume * 1000) / 1000;
  return volume;
}

export function pickTier(
  tiers: StorageFeeTier[],
  ageDays: number
): StorageFeeTier | null {
  const sorted = [...tiers].sort((a, b) => a.sortOrder - b.sortOrder || a.minDays - b.minDays);
  for (const t of sorted) {
    const maxOk = t.maxDays == null || ageDays <= t.maxDays;
    if (ageDays >= t.minDays && maxOk) return t;
  }
  return sorted[sorted.length - 1] || null;
}

export function daysBetween(from: Date, to: Date): number {
  const ms = to.getTime() - from.getTime();
  return Math.max(0, Math.floor(ms / (24 * 60 * 60 * 1000)));
}

export type StoragePreviewLine = {
  customerId: string;
  customerCode: string | null;
  customerName: string;
  skuId: string;
  skuCode: string;
  qty: number;
  ageDays: number;
  volumeM3: number;
  unitPriceCents: number;
  surchargeCents: number;
  feeCents: number;
  note: string;
};

/** 试算：按当前库存计提 1 天仓租（可选能力，不替代按件收费） */
export async function previewStorageFee(options?: {
  customerId?: string;
  asOf?: Date;
}): Promise<StoragePreviewLine[]> {
  const asOf = options?.asOf ?? new Date();
  const customers = await prisma.customer.findMany({
    where: {
      status: "active",
      storageBillingEnabled: true,
      storageStrategyId: { not: null },
      ...(options?.customerId ? { id: options.customerId } : {}),
    },
    include: {
      storageStrategy: { include: { tiers: true } },
      inventories: { include: { sku: true } },
    },
  });

  const lines: StoragePreviewLine[] = [];

  for (const customer of customers) {
    const strategy = customer.storageStrategy;
    if (!strategy || !strategy.enabled) continue;

    for (const inv of customer.inventories) {
      const qty = inv.availableQty + inv.lockedQty;
      if (qty <= 0) continue;

      const stockedAt = inv.stockedAt || inv.updatedAt;
      const ageDays = daysBetween(stockedAt, asOf);

      if (strategy.rentFreeType === "first_n_days" && strategy.rentFreeDays > 0) {
        if (ageDays < strategy.rentFreeDays) continue;
        // 免租期仅影响是否开始计费；库龄阶梯仍按真实库龄
      }

      let unitVol = skuVolumeM3(inv.sku);
      if (unitVol == null) {
        // 无尺寸则跳过该 SKU（需先维护长宽高）
        continue;
      }
      if (strategy.minSkuVolumeM3 > 0) {
        unitVol = Math.max(unitVol, strategy.minSkuVolumeM3);
      }
      const volume = roundVolume(unitVol * qty, strategy.volumeRounding);
      if (volume <= 0) continue;

      const tier = pickTier(strategy.tiers, ageDays);
      if (!tier) continue;

      const surcharge =
        strategy.surchargeType === "peak_season" ? strategy.surchargeCents : 0;
      const unit = tier.unitPriceCents + surcharge;
      const feeCents = Math.round(volume * unit);

      if (feeCents <= 0) continue;

      lines.push({
        customerId: customer.id,
        customerCode: customer.code,
        customerName: customer.name,
        skuId: inv.skuId,
        skuCode: inv.sku.skuCode,
        qty,
        ageDays,
        volumeM3: volume,
        unitPriceCents: tier.unitPriceCents,
        surchargeCents: surcharge,
        feeCents,
        note: `仓租 ${strategy.name} · ${inv.sku.skuCode} · 库龄${ageDays}天 · ${volume.toFixed(4)}m³ × $${(unit / 100).toFixed(2)}`,
      });
    }
  }

  return lines;
}

/** 计提仓租并扣余额（管理员手动触发；同一天同一客户可防重复） */
export async function chargeStorageFee(params: {
  customerId?: string;
  operatorId?: string;
  asOf?: Date;
  force?: boolean;
}) {
  const asOf = params.asOf ?? new Date();
  const dayKey = asOf.toISOString().slice(0, 10);
  const lines = await previewStorageFee({
    customerId: params.customerId,
    asOf,
  });

  const byCustomer = new Map<string, StoragePreviewLine[]>();
  for (const line of lines) {
    const arr = byCustomer.get(line.customerId) || [];
    arr.push(line);
    byCustomer.set(line.customerId, arr);
  }

  const results: { customerId: string; feeCents: number; skipped?: string }[] =
    [];

  for (const [customerId, custLines] of Array.from(byCustomer.entries())) {
    const ref = `STORAGE-${dayKey}`;
    if (!params.force) {
      const existed = await prisma.transaction.findFirst({
        where: {
          customerId,
          type: "charge",
          refOrderNo: ref,
        },
      });
      if (existed) {
        results.push({
          customerId,
          feeCents: 0,
          skipped: "今日已计提过仓租",
        });
        continue;
      }
    }

    const feeCents = custLines.reduce((s, l) => s + l.feeCents, 0);
    if (feeCents <= 0) continue;

    await prisma.$transaction(async (tx) => {
      const customer = await tx.customer.findUniqueOrThrow({
        where: { id: customerId },
      });
      const newBalance = customer.balanceCents - feeCents;
      await tx.customer.update({
        where: { id: customerId },
        data: { balanceCents: newBalance },
      });
      await tx.transaction.create({
        data: {
          customerId,
          type: "charge",
          amountCents: -feeCents,
          balanceAfterCents: newBalance,
          refOrderNo: ref,
          note: `仓租计提 ${dayKey} · ${custLines.length} 行 · $${(feeCents / 100).toFixed(2)}（辅收费，主流程仍按件）`,
          operatorId: params.operatorId,
        },
      });
    });

    results.push({ customerId, feeCents });
  }

  return { dayKey, lines, results };
}
