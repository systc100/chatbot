import Link from "next/link";
import { EmptyState } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/session";

export default async function InventoryPage() {
  const session = await requireCustomer();
  const rows = await prisma.inventory.findMany({
    where: { customerId: session.user.customerId! },
    include: { sku: true },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div>
      <div className="mb-6">
        <h1 className="page-title">库存查询</h1>
        <p className="page-desc">按 SKU 查看可用 / 占用 / 残次库存</p>
      </div>
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>SKU</th>
              <th>品名</th>
              <th>可用</th>
              <th>占用</th>
              <th>残次</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="font-medium">{r.sku.skuCode}</td>
                <td>{r.sku.nameCn}</td>
                <td>{r.availableQty}</td>
                <td>{r.lockedQty}</td>
                <td>{r.defectiveQty}</td>
                <td>
                  <Link
                    href={`/inventory/${r.skuId}`}
                    className="text-sm underline"
                    style={{ color: "var(--brand)" }}
                  >
                    流水
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 ? <EmptyState text="暂无库存" /> : null}
      </div>
    </div>
  );
}
