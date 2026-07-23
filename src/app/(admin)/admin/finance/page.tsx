import Link from "next/link";
import { EmptyState } from "@/components/ui";
import { formatMoney } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { MonthExportButton } from "./month-export";

export default async function AdminFinancePage() {
  await requireAdmin();
  const customers = await prisma.customer.findMany({
    where: { status: { in: ["active", "disabled"] } },
    orderBy: { code: "asc" },
  });
  const txs = await prisma.transaction.findMany({
    orderBy: { createdAt: "desc" },
    take: 150,
    include: { customer: true },
  });

  const typeLabel: Record<string, string> = {
    recharge: "充值",
    charge: "扣费",
    refund: "退款",
    adjust: "调整",
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">财务管理</h1>
          <p className="page-desc">全部流水、充值入口与月账单导出</p>
        </div>
        <MonthExportButton />
      </div>

      <div className="mb-6 table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>客户</th>
              <th>余额</th>
              <th>透支额度</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id}>
                <td>
                  {c.code} · {c.name}
                </td>
                <td>{formatMoney(c.balanceCents)}</td>
                <td>{formatMoney(c.creditLimitCents)}</td>
                <td>
                  <Link
                    href={`/admin/customers/${c.id}`}
                    className="text-sm underline"
                    style={{ color: "var(--brand)" }}
                  >
                    充值/设置
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mb-3 font-medium">最近流水</h2>
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>时间</th>
              <th>客户</th>
              <th>类型</th>
              <th>金额</th>
              <th>余额后</th>
              <th>单号</th>
              <th>备注</th>
            </tr>
          </thead>
          <tbody>
            {txs.map((t) => (
              <tr key={t.id}>
                <td>{t.createdAt.toLocaleString("zh-CN")}</td>
                <td>
                  {t.customer.code} · {t.customer.name}
                </td>
                <td>{typeLabel[t.type] || t.type}</td>
                <td>{formatMoney(t.amountCents)}</td>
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
