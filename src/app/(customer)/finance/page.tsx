import { EmptyState } from "@/components/ui";
import { formatMoney } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/session";
import { getCustomerUnitPriceCents } from "@/lib/settings";

export default async function FinancePage() {
  const session = await requireCustomer();
  const customer = await prisma.customer.findUniqueOrThrow({
    where: { id: session.user.customerId! },
  });
  const unitPrice = await getCustomerUnitPriceCents(customer.unitPriceCents);
  const txs = await prisma.transaction.findMany({
    where: { customerId: customer.id },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const typeLabel: Record<string, string> = {
    recharge: "充值",
    charge: "扣费",
    refund: "退款",
    adjust: "调整",
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="page-title">财务中心</h1>
        <p className="page-desc">余额、充值与按件扣费流水</p>
      </div>
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="card-panel">
          <div className="text-sm" style={{ color: "var(--muted)" }}>
            当前余额
          </div>
          <div className="mt-2 text-2xl font-semibold">
            {formatMoney(customer.balanceCents)}
          </div>
        </div>
        <div className="card-panel">
          <div className="text-sm" style={{ color: "var(--muted)" }}>
            单件操作费
          </div>
          <div className="mt-2 text-2xl font-semibold">
            {formatMoney(unitPrice)}
          </div>
        </div>
        <div className="card-panel">
          <div className="text-sm" style={{ color: "var(--muted)" }}>
            透支额度
          </div>
          <div className="mt-2 text-2xl font-semibold">
            {formatMoney(customer.creditLimitCents)}
          </div>
        </div>
      </div>
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>时间</th>
              <th>类型</th>
              <th>金额</th>
              <th>余额后</th>
              <th>关联单号</th>
              <th>备注</th>
            </tr>
          </thead>
          <tbody>
            {txs.map((t) => (
              <tr key={t.id}>
                <td>{t.createdAt.toLocaleString("zh-CN")}</td>
                <td>{typeLabel[t.type] || t.type}</td>
                <td style={{ color: t.amountCents < 0 ? "var(--danger)" : "var(--ok)" }}>
                  {formatMoney(t.amountCents)}
                </td>
                <td>{formatMoney(t.balanceAfterCents)}</td>
                <td>{t.refOrderNo || "-"}</td>
                <td>{t.note || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {txs.length === 0 ? <EmptyState text="暂无流水" /> : null}
      </div>
    </div>
  );
}
