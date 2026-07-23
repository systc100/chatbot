import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/session";

export default async function InboundDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const session = await requireCustomer();
  const order = await prisma.inboundOrder.findFirst({
    where: { id: params.id, customerId: session.user.customerId! },
    include: { items: { include: { sku: true } } },
  });
  if (!order) notFound();

  return (
    <div>
      <div className="mb-6">
        <Link href="/inbound" className="text-sm underline" style={{ color: "var(--brand)" }}>
          ← 返回列表
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="page-title">{order.orderNo}</h1>
          <StatusBadge status={order.status} />
        </div>
        <p className="page-desc">
          {order.shippingMethod || "-"} · 跟踪号 {order.trackingNo || "-"} · 箱数{" "}
          {order.boxCount}
        </p>
      </div>
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>SKU</th>
              <th>品名</th>
              <th>预报数</th>
              <th>实收</th>
              <th>破损</th>
              <th>差异</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => {
              const diff = item.receivedQty - item.expectedQty;
              return (
                <tr key={item.id}>
                  <td>{item.sku.skuCode}</td>
                  <td>{item.sku.nameCn}</td>
                  <td>{item.expectedQty}</td>
                  <td>{item.receivedQty}</td>
                  <td>{item.damagedQty}</td>
                  <td>
                    {order.status === "pending" || order.status === "arrived"
                      ? "-"
                      : diff === 0 && item.damagedQty === 0
                        ? "无"
                        : diff > 0
                          ? `多收 ${diff}`
                          : diff < 0
                            ? `少收 ${Math.abs(diff)}`
                            : item.damagedQty > 0
                              ? `破损 ${item.damagedQty}`
                              : "-"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-sm" style={{ color: "var(--muted)" }}>
        请打印箱唛（单号 {order.orderNo}）贴箱后发货到仓。
      </p>
    </div>
  );
}
