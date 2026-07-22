import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { ReceivingForm } from "./receiving-form";

export default async function ReceivingDetailPage({
  params,
}: {
  params: { id: string };
}) {
  await requireAdmin();
  const order = await prisma.inboundOrder.findUnique({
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
        <Link href="/admin/receiving" className="text-sm underline" style={{ color: "var(--brand)" }}>
          ← 返回列表
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="page-title">{order.orderNo}</h1>
          <StatusBadge status={order.status} />
        </div>
        <p className="page-desc">
          {order.customer.code} · {order.customer.name} · 跟踪号{" "}
          {order.trackingNo || "-"}
        </p>
      </div>
      <ReceivingForm
        orderId={order.id}
        status={order.status}
        items={order.items.map((i) => ({
          id: i.id,
          skuCode: i.sku.skuCode,
          nameCn: i.sku.nameCn,
          expectedQty: i.expectedQty,
          receivedQty: i.receivedQty,
          damagedQty: i.damagedQty,
        }))}
      />
    </div>
  );
}
