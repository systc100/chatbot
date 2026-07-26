import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { StorageStrategyForm } from "../strategy-form";

export default async function EditStorageStrategyPage({
  params,
}: {
  params: { id: string };
}) {
  await requireAdmin();
  const row = await prisma.storageFeeStrategy.findUnique({
    where: { id: params.id },
    include: { tiers: { orderBy: { sortOrder: "asc" } } },
  });
  if (!row) notFound();

  return (
    <div>
      <div className="mb-6">
        <Link href="/admin/storage" className="text-sm underline" style={{ color: "var(--brand)" }}>
          ← 返回列表
        </Link>
        <h1 className="page-title mt-2">编辑仓租策略 · {row.name}</h1>
      </div>
      <StorageStrategyForm
        id={row.id}
        initial={{
          name: row.name,
          currency: row.currency,
          volumeRounding: row.volumeRounding as "none" | "ceil_0_01" | "ceil_0_001",
          rentFreeType: row.rentFreeType as "none" | "first_n_days",
          rentFreeDays: String(row.rentFreeDays),
          surchargeType: row.surchargeType as "none" | "peak_season",
          surcharge: (row.surchargeCents / 100).toFixed(2),
          minSkuVolumeM3: String(row.minSkuVolumeM3),
          enabled: row.enabled,
          note: row.note || "",
          tiers: row.tiers.map((t) => ({
            minDays: String(t.minDays),
            maxDays: t.maxDays == null ? "" : String(t.maxDays),
            unitPrice: (t.unitPriceCents / 100).toFixed(2),
          })),
        }}
      />
    </div>
  );
}
