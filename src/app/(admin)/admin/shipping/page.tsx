import Link from "next/link";
import { EmptyState, StatusBadge } from "@/components/ui";
import { formatMoney } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";

export default async function ShippingPage({
  searchParams,
}: {
  searchParams: { customerId?: string };
}) {
  await requireAdmin();
  const customers = await prisma.customer.findMany({
    where: { status: "active" },
    orderBy: { code: "asc" },
  });
  const orders = await prisma.outboundOrder.findMany({
    where: {
      status: { in: ["pending", "processing"] },
      ...(searchParams.customerId
        ? { customerId: searchParams.customerId }
        : {}),
    },
    orderBy: { createdAt: "asc" },
    include: { customer: true, items: true },
  });

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">出库作业</h1>
          <p className="page-desc">拣货打包、回填跟踪号并标记发货（触发扣费）</p>
        </div>
        <form className="flex gap-2">
          <select
            name="customerId"
            className="input"
            defaultValue={searchParams.customerId || ""}
          >
            <option value="">全部客户</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} · {c.name}
              </option>
            ))}
          </select>
          <button className="btn-secondary" type="submit">
            筛选
          </button>
        </form>
      </div>
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>单号</th>
              <th>客户</th>
              <th>收件人</th>
              <th>件数</th>
              <th>预估费用</th>
              <th>状态</th>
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
                <td>{o.recipientName}</td>
                <td>{o.totalPieces}</td>
                <td>{formatMoney(o.feeCents)}</td>
                <td>
                  <StatusBadge status={o.status} />
                </td>
                <td>
                  <Link
                    href={`/admin/shipping/${o.id}`}
                    className="text-sm underline"
                    style={{ color: "var(--brand)" }}
                  >
                    处理
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders.length === 0 ? <EmptyState text="暂无待处理出库单" /> : null}
      </div>
    </div>
  );
}
