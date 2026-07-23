import Link from "next/link";
import { StatCard } from "@/components/ui";
import { formatMoney } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/session";

export default async function CustomerDashboard() {
  const session = await requireCustomer();
  const customerId = session.user.customerId!;

  const [customer, invAgg, pendingOut, shippedOut, openInbound] =
    await Promise.all([
      prisma.customer.findUniqueOrThrow({ where: { id: customerId } }),
      prisma.inventory.aggregate({
        where: { customerId },
        _sum: { availableQty: true, lockedQty: true, defectiveQty: true },
      }),
      prisma.outboundOrder.count({
        where: { customerId, status: { in: ["pending", "processing"] } },
      }),
      prisma.outboundOrder.count({
        where: { customerId, status: "shipped" },
      }),
      prisma.inboundOrder.count({
        where: {
          customerId,
          status: { in: ["pending", "arrived", "receiving"] },
        },
      }),
    ]);

  return (
    <div>
      <div className="mb-6">
        <h1 className="page-title">工作台</h1>
        <p className="page-desc">
          客户编码 {customer.code} · 欢迎回来，{customer.contact}
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="账户余额" value={formatMoney(customer.balanceCents)} />
        <StatCard
          label="可用库存"
          value={invAgg._sum.availableQty ?? 0}
          hint={`占用 ${invAgg._sum.lockedQty ?? 0} · 残次 ${invAgg._sum.defectiveQty ?? 0}`}
        />
        <StatCard label="待处理出库" value={pendingOut} />
        <StatCard label="已发货订单" value={shippedOut} />
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Link href="/outbound/new" className="card-panel hover:border-[var(--brand)]">
          <div className="font-medium">新建出库订单</div>
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
            一件代发，上传面单后由仓库处理
          </p>
        </Link>
        <Link href="/inbound/new" className="card-panel hover:border-[var(--brand)]">
          <div className="font-medium">新建入库预报</div>
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
            当前进行中 {openInbound} 单
          </p>
        </Link>
        <Link href="/finance" className="card-panel hover:border-[var(--brand)]">
          <div className="font-medium">查看账单流水</div>
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
            充值记录与按件扣费明细
          </p>
        </Link>
      </div>
    </div>
  );
}
