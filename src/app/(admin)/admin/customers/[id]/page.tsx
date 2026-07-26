import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/ui";
import { formatMoney } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { getDefaultUnitPriceCents } from "@/lib/settings";
import { CustomerAdminActions } from "./actions";

export default async function AdminCustomerDetailPage({
  params,
}: {
  params: { id: string };
}) {
  await requireAdmin();
  const customer = await prisma.customer.findUnique({
    where: { id: params.id },
    include: { users: true },
  });
  if (!customer) notFound();
  const defaultPrice = await getDefaultUnitPriceCents();
  const strategies = await prisma.storageFeeStrategy.findMany({
    where: { enabled: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return (
    <div>
      <div className="mb-6">
        <Link href="/admin/customers" className="text-sm underline" style={{ color: "var(--brand)" }}>
          ← 返回列表
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="page-title">
            {customer.code || "未分配编码"} · {customer.name}
          </h1>
          <StatusBadge status={customer.status} />
        </div>
        <p className="page-desc">
          {customer.contact} · {customer.users[0]?.email} · 余额{" "}
          {formatMoney(customer.balanceCents)}
        </p>
      </div>
      <CustomerAdminActions
        customerId={customer.id}
        status={customer.status}
        unitPriceCents={customer.unitPriceCents}
        creditLimitCents={customer.creditLimitCents}
        defaultUnitPriceCents={defaultPrice}
        storageBillingEnabled={customer.storageBillingEnabled}
        storageStrategyId={customer.storageStrategyId}
        strategies={strategies}
      />
    </div>
  );
}
