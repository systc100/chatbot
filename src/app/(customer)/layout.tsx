import { CustomerAnnouncements } from "@/components/announcements";
import { AppShell } from "@/components/ui";
import { getActiveAnnouncements } from "@/lib/announcements";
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
  const announcements = await getActiveAnnouncements();

  return (
    <AppShell
      title={`${session.user.customerName || "货主"} · ${session.user.customerCode || ""}`}
      nav={nav}
    >
      <CustomerAnnouncements
        items={announcements.map((a) => ({
          id: a.id,
          title: a.title,
          content: a.content,
          displayType: a.displayType,
        }))}
      />
      {children}
    </AppShell>
  );
}
