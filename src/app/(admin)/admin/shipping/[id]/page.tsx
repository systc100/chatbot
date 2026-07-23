import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/ui";
import { formatMoney } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { ShipForm } from "./ship-form";

export default async function ShippingDetailPage({
  params,
}: {
  params: { id: string };
}) {
  await requireAdmin();
  const order = await prisma.outboundOrder.findUnique({
    where: { id: params.id },
    include: {
      customer: true,
      items: { include: { sku: true } },
    },
  });
  if (!order) notFound();

  return (
    <div>
      <div className="mb-6">
        <Link href="/admin/shipping" className="text-sm underline" style={{ color: "var(--brand)" }}>
          ← 返回列表
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="page-title">{order.orderNo}</h1>
          <StatusBadge status={order.status} />
        </div>
        <p className="page-desc">
          {order.customer.code} · {order.recipientName} ·{" "}
          {[order.address, order.city, order.state, order.zip, order.country]
            .filter(Boolean)
            .join(", ")}
        </p>
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className="card-panel text-sm">
          <div style={{ color: "var(--muted)" }}>预估费用</div>
          <div className="mt-1 font-medium">{formatMoney(order.feeCents)}</div>
        </div>
        <div className="card-panel text-sm">
          <div style={{ color: "var(--muted)" }}>客户余额</div>
          <div className="mt-1 font-medium">
            {formatMoney(order.customer.balanceCents)}
          </div>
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
                打开 PDF
              </a>
            ) : (
              "-"
            )}
          </div>
        </div>
      </div>

      <div className="mb-4 table-wrap">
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

      {order.status === "pending" || order.status === "processing" ? (
        <ShipForm orderId={order.id} trackingNo={order.trackingNo || ""} />
      ) : (
        <p className="text-sm" style={{ color: "var(--muted)" }}>
          当前状态不可发货。
        </p>
      )}
    </div>
  );
}
