import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/session";

export default async function InventoryLogPage({
  params,
}: {
  params: { skuId: string };
}) {
  const session = await requireCustomer();
  const sku = await prisma.sku.findFirst({
    where: { id: params.skuId, customerId: session.user.customerId! },
  });
  if (!sku) notFound();

  const logs = await prisma.inventoryLog.findMany({
    where: { customerId: session.user.customerId!, skuId: sku.id },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div>
      <div className="mb-6">
        <Link href="/inventory" className="text-sm underline" style={{ color: "var(--brand)" }}>
          ← 返回库存
        </Link>
        <h1 className="page-title mt-2">
          库存流水 · {sku.skuCode}
        </h1>
        <p className="page-desc">{sku.nameCn}</p>
      </div>
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>时间</th>
              <th>类型</th>
              <th>单据</th>
              <th>变动</th>
              <th>前</th>
              <th>后</th>
              <th>备注</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id}>
                <td>{l.createdAt.toLocaleString("zh-CN")}</td>
                <td>{l.changeType}</td>
                <td>{l.refNo || "-"}</td>
                <td>{l.deltaQty > 0 ? `+${l.deltaQty}` : l.deltaQty}</td>
                <td>{l.beforeQty}</td>
                <td>{l.afterQty}</td>
                <td>{l.note || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {logs.length === 0 ? <EmptyState text="暂无流水" /> : null}
      </div>
    </div>
  );
}
