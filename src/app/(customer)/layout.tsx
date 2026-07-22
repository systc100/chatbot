import { AppShell } from "@/components/ui";
import { requireCustomer } from "@/lib/session";

const nav = [
  { href: "/dashboard", label: "工作台" },
  { href: "/skus", label: "SKU 管理" },
  { href: "/inbound", label: "入库预报" },
  { href: "/inventory", label: "库存查询" },
  { href: "/outbound", label: "出库订单" },
  { href: "/finance", label: "财务中心" },
  { href: "/account", label: "账户设置" },
];

export default async function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireCustomer();
  return (
    <AppShell
      title={`${session.user.customerName || "货主"} · ${session.user.customerCode || ""}`}
      nav={nav}
    >
      {children}
    </AppShell>
  );
}
