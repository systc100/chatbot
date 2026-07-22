import { EmptyState } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { AdjustForm } from "./adjust-form";

export default async function AdminInventoryPage() {
  await requireAdmin();
  const rows = await prisma.inventory.findMany({
    include: { sku: true, customer: true },
    orderBy: [{ customer: { code: "asc" } }, { sku: { skuCode: "asc" } }],
  });
  const customers = await prisma.customer.findMany({
    where: { status: "active" },
    include: { skus: { orderBy: { skuCode: "asc" } } },
    orderBy: { code: "asc" },
  });

  return (
    <div>
      <div className="mb-6">
        <h1 className="page-title">库存管理</h1>
        <p className="page-desc">全部客户库存总览，支持带原因的手工调整</p>
      </div>
      <AdjustForm
        customers={customers.map((c) => ({
          id: c.id,
          label: `${c.code} · ${c.name}`,
          skus: c.skus.map((s) => ({ id: s.id, label: `${s.skuCode} · ${s.nameCn}` })),
        }))}
      />
      <div className="mt-6 table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>客户</th>
              <th>SKU</th>
              <th>可用</th>
              <th>占用</th>
              <th>残次</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  {r.customer.code} · {r.customer.name}
                </td>
                <td>
                  {r.sku.skuCode}
                  <div className="text-xs" style={{ color: "var(--muted)" }}>
                    {r.sku.nameCn}
                  </div>
                </td>
                <td>{r.availableQty}</td>
                <td>{r.lockedQty}</td>
                <td>{r.defectiveQty}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 ? <EmptyState text="暂无库存记录" /> : null}
      </div>
    </div>
  );
}
