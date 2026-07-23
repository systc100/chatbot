import Link from "next/link";
import { EmptyState, StatusBadge } from "@/components/ui";
import { formatMoney } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/session";

export default async function OutboundListPage() {
  const session = await requireCustomer();
  const orders = await prisma.outboundOrder.findMany({
    where: { customerId: session.user.customerId! },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">出库订单</h1>
          <p className="page-desc">一件代发 · 仅待处理可取消</p>
        </div>
        <Link href="/outbound/new" className="btn-primary">
          新建订单
        </Link>
      </div>
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>单号</th>
              <th>状态</th>
              <th>收件人</th>
              <th>件数</th>
              <th>费用</th>
              <th>跟踪号</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td className="font-medium">{o.orderNo}</td>
                <td>
                  <StatusBadge status={o.status} />
                </td>
                <td>{o.recipientName}</td>
                <td>{o.totalPieces}</td>
                <td>{formatMoney(o.feeCents)}</td>
                <td>{o.trackingNo || "-"}</td>
                <td>
                  <Link
                    href={`/outbound/${o.id}`}
                    className="text-sm underline"
                    style={{ color: "var(--brand)" }}
                  >
                    详情
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders.length === 0 ? <EmptyState text="暂无出库订单" /> : null}
      </div>
    </div>
  );
}
