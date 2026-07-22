import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/ui";
import { formatMoney } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/session";
import { CancelOutboundButton } from "./cancel-button";

export default async function OutboundDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const session = await requireCustomer();
  const order = await prisma.outboundOrder.findFirst({
    where: { id: params.id, customerId: session.user.customerId! },
    include: { items: { include: { sku: true } } },
  });
  if (!order) notFound();

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/outbound" className="text-sm underline" style={{ color: "var(--brand)" }}>
            ← 返回列表
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="page-title">{order.orderNo}</h1>
            <StatusBadge status={order.status} />
          </div>
          <p className="page-desc">
            {order.recipientName} · {order.address} · 费用{" "}
            {formatMoney(order.feeCents)}
          </p>
        </div>
        {order.status === "pending" ? (
          <CancelOutboundButton orderId={order.id} />
        ) : null}
      </div>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className="card-panel text-sm">
          <div style={{ color: "var(--muted)" }}>跟踪号</div>
          <div className="mt-1 font-medium">{order.trackingNo || "-"}</div>
        </div>
        <div className="card-panel text-sm">
          <div style={{ color: "var(--muted)" }}>面单</div>
          <div className="mt-1">
            {order.labelFileUrl ? (
              <a
                href={order.labelFileUrl}
                target="_blank"
                className="underline"
                style={{ color: "var(--brand)" }}
              >
                查看 PDF
              </a>
            ) : (
              "-"
            )}
          </div>
        </div>
        <div className="card-panel text-sm">
          <div style={{ color: "var(--muted)" }}>发货时间</div>
          <div className="mt-1 font-medium">
            {order.shippedAt?.toLocaleString("zh-CN") || "-"}
          </div>
        </div>
      </div>
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>SKU</th>
              <th>品名</th>
              <th>数量</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.id}>
                <td>{item.sku.skuCode}</td>
                <td>{item.sku.nameCn}</td>
                <td>{item.qty}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
