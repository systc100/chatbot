import { getServerSession } from "next-auth";
import { z } from "zod";
import { jsonError, jsonOk } from "@/lib/api";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const tierSchema = z.object({
  minDays: z.number().int().min(0),
  maxDays: z.number().int().min(0).nullable(),
  unitPriceCents: z.number().int().min(0),
});

const schema = z.object({
  name: z.string().min(1).optional(),
  type: z.string().optional(),
  currency: z.string().optional(),
  billingUnit: z.string().optional(),
  volumeRounding: z.enum(["none", "ceil_0_01", "ceil_0_001"]).optional(),
  rentFreeType: z.enum(["none", "first_n_days"]).optional(),
  rentFreeDays: z.number().int().min(0).optional(),
  surchargeType: z.enum(["none", "peak_season"]).optional(),
  surchargeCents: z.number().int().min(0).optional(),
  minSkuVolumeM3: z.number().min(0).optional(),
  billingMode: z.string().optional(),
  enabled: z.boolean().optional(),
  note: z.string().nullable().optional(),
  tiers: z.array(tierSchema).min(1).optional(),
});

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin") return jsonError("无权限", 403);
  const row = await prisma.storageFeeStrategy.findUnique({
    where: { id: params.id },
    include: { tiers: { orderBy: { sortOrder: "asc" } }, customers: true },
  });
  if (!row) return jsonError("不存在", 404);
  return jsonOk(row);
}

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin") return jsonError("无权限", 403);
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return jsonError("参数错误");

  const { tiers, ...rest } = parsed.data;

  try {
    const row = await prisma.$transaction(async (tx) => {
      if (tiers) {
        await tx.storageFeeTier.deleteMany({ where: { strategyId: params.id } });
        await tx.storageFeeTier.createMany({
          data: tiers.map((t, i) => ({
            strategyId: params.id,
            minDays: t.minDays,
            maxDays: t.maxDays,
            unitPriceCents: t.unitPriceCents,
            sortOrder: i,
          })),
        });
      }
      return tx.storageFeeStrategy.update({
        where: { id: params.id },
        data: rest,
        include: { tiers: { orderBy: { sortOrder: "asc" } } },
      });
    });
    return jsonOk(row);
  } catch {
    return jsonError("保存失败");
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin") return jsonError("无权限", 403);

  const linked = await prisma.customer.count({
    where: { storageStrategyId: params.id },
  });
  if (linked > 0) {
    return jsonError("仍有客户绑定该策略，请先解绑");
  }

  try {
    await prisma.storageFeeStrategy.delete({ where: { id: params.id } });
    return jsonOk({ ok: true });
  } catch {
    return jsonError("删除失败");
  }
}
