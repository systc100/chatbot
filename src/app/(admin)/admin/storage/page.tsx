import Link from "next/link";
import { EmptyState } from "@/components/ui";
import { formatMoney } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { StorageChargePanel } from "./charge-panel";

export default async function StorageStrategiesPage() {
  await requireAdmin();
  const rows = await prisma.storageFeeStrategy.findMany({
    include: {
      tiers: { orderBy: { sortOrder: "asc" } },
      customers: { select: { id: true, code: true, name: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">仓租策略</h1>
          <p className="page-desc">
            可选能力（库龄阶梯 × 体积/天）。主流程仍是按件收费；仅对开启仓租的客户生效。
          </p>
        </div>
        <Link href="/admin/storage/new" className="btn-primary">
          创建策略
        </Link>
      </div>

      <StorageChargePanel />

      <div className="mt-6 table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>策略名称</th>
              <th>类型</th>
              <th>计费单位</th>
              <th>库龄阶梯</th>
              <th>绑定客户</th>
              <th>状态</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="font-medium">{r.name}</td>
                <td>{r.type === "dropship" ? "一件代发仓租" : r.type}</td>
                <td>立方米/天</td>
                <td className="text-xs">
                  {r.tiers
                    .map(
                      (t) =>
                        `${t.minDays}-${t.maxDays ?? "∞"}天 ${formatMoney(t.unitPriceCents)}`
                    )
                    .join("；") || "-"}
                </td>
                <td>{r.customers.length}</td>
                <td>{r.enabled ? "启用" : "停用"}</td>
                <td>
                  <Link
                    href={`/admin/storage/${r.id}`}
                    className="text-sm underline"
                    style={{ color: "var(--brand)" }}
                  >
                    编辑
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 ? (
          <EmptyState text="暂无仓租策略。需要时再创建，不影响按件主流程。" />
        ) : null}
      </div>
    </div>
  );
}
