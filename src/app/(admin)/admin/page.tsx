import Link from "next/link";
import { StatCard } from "@/components/ui";
import { formatMoney } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";

export default async function AdminDashboard() {
  await requireAdmin();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [pendingCustomers, pendingInbound, pendingOutbound, lowBalance] =
    await Promise.all([
      prisma.customer.count({ where: { status: "pending" } }),
      prisma.inboundOrder.count({
        where: { status: { in: ["pending", "arrived", "receiving"] } },
      }),
      prisma.outboundOrder.count({
        where: { status: { in: ["pending", "processing"] } },
      }),
      prisma.customer.findMany({
        where: { status: "active", balanceCents: { lt: 500 } },
        orderBy: { balanceCents: "asc" },
        take: 8,
      }),
    ]);

  return (
    <div>
      <div className="mb-6">
        <h1 className="page-title">管理员工作台</h1>
        <p className="page-desc">今日待办与风险提醒</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="待审核客户" value={pendingCustomers} />
        <StatCard label="待收货入库" value={pendingInbound} />
        <StatCard label="待处理出库" value={pendingOutbound} />
        <StatCard label="低余额客户" value={lowBalance.length} hint="余额 &lt; $5" />
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="card-panel">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-medium">快捷入口</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/customers" className="btn-secondary">
              客户审核
            </Link>
            <Link href="/admin/receiving" className="btn-secondary">
              收货作业
            </Link>
            <Link href="/admin/shipping" className="btn-secondary">
              出库发货
            </Link>
            <Link href="/admin/finance" className="btn-secondary">
              手工充值
            </Link>
          </div>
        </div>
        <div className="card-panel">
          <h2 className="mb-3 font-medium">余额不足提醒</h2>
          {lowBalance.length === 0 ? (
            <p className="text-sm" style={{ color: "var(--muted)" }}>
              暂无低余额客户
            </p>
          ) : (
            <ul className="space-y-2 text-sm">
              {lowBalance.map((c) => (
                <li key={c.id} className="flex justify-between">
                  <span>
                    {c.code} · {c.name}
                  </span>
                  <span style={{ color: "var(--danger)" }}>
                    {formatMoney(c.balanceCents)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
