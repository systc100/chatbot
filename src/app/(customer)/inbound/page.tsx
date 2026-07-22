import Link from "next/link";
import { EmptyState, StatusBadge } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/session";

export default async function InboundListPage() {
  const session = await requireCustomer();
  const orders = await prisma.inboundOrder.findMany({
    where: { customerId: session.user.customerId! },
    orderBy: { createdAt: "desc" },
    include: { items: true },
  });

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">入库预报</h1>
          <p className="page-desc">创建 ASN，跟踪收货与差异</p>
        </div>
        <Link href="/inbound/new" className="btn-primary">
          新建预报
        </Link>
      </div>
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>单号</th>
              <th>状态</th>
              <th>物流</th>
              <th>箱数</th>
              <th>SKU 行</th>
              <th>创建时间</th>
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
                <td>
                  {o.shippingMethod || "-"} {o.trackingNo ? `· ${o.trackingNo}` : ""}
                </td>
                <td>{o.boxCount}</td>
                <td>{o.items.length}</td>
                <td>{o.createdAt.toLocaleString("zh-CN")}</td>
                <td>
                  <Link
                    href={`/inbound/${o.id}`}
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
        {orders.length === 0 ? <EmptyState text="暂无入库预报" /> : null}
      </div>
    </div>
  );
}
