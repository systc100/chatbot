import Link from "next/link";
import { EmptyState, StatusBadge } from "@/components/ui";
import { formatMoney } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";

export default async function AdminCustomersPage() {
  await requireAdmin();
  const customers = await prisma.customer.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    include: { users: { select: { email: true } } },
  });

  return (
    <div>
      <div className="mb-6">
        <h1 className="page-title">客户管理</h1>
        <p className="page-desc">审核开通、专属单价、透支额度与充值入口</p>
      </div>
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>编码</th>
              <th>名称</th>
              <th>邮箱</th>
              <th>状态</th>
              <th>余额</th>
              <th>单价</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id}>
                <td>{c.code || "-"}</td>
                <td>
                  {c.name}
                  <div className="text-xs" style={{ color: "var(--muted)" }}>
                    {c.contact} {c.phone || ""}
                  </div>
                </td>
                <td>{c.users[0]?.email || "-"}</td>
                <td>
                  <StatusBadge status={c.status} />
                </td>
                <td>{formatMoney(c.balanceCents)}</td>
                <td>
                  {c.unitPriceCents != null
                    ? formatMoney(c.unitPriceCents)
                    : "默认"}
                </td>
                <td>
                  <Link
                    href={`/admin/customers/${c.id}`}
                    className="text-sm underline"
                    style={{ color: "var(--brand)" }}
                  >
                    管理
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {customers.length === 0 ? <EmptyState text="暂无客户" /> : null}
      </div>
    </div>
  );
}
