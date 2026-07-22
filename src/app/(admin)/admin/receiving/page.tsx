import Link from "next/link";
import { EmptyState, StatusBadge } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";

export default async function ReceivingPage() {
  await requireAdmin();
  const orders = await prisma.inboundOrder.findMany({
    where: { status: { in: ["pending", "arrived", "receiving"] } },
    orderBy: { createdAt: "asc" },
    include: { customer: true, items: true },
  });

  return (
    <div>
      <div className="mb-6">
        <h1 className="page-title">收货作业</h1>
        <p className="page-desc">按入库预报录入实收、标记差异并确认上架</p>
      </div>
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>单号</th>
              <th>客户</th>
              <th>状态</th>
              <th>箱数</th>
              <th>SKU 行</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td className="font-medium">{o.orderNo}</td>
                <td>
                  {o.customer.code} · {o.customer.name}
                </td>
                <td>
                  <StatusBadge status={o.status} />
                </td>
                <td>{o.boxCount}</td>
                <td>{o.items.length}</td>
                <td>
                  <Link
                    href={`/admin/receiving/${o.id}`}
                    className="text-sm underline"
                    style={{ color: "var(--brand)" }}
                  >
                    收货
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders.length === 0 ? <EmptyState text="暂无待收货单据" /> : null}
      </div>
    </div>
  );
}
