import { AppShell } from "@/components/ui";
import { requireAdmin } from "@/lib/session";

const nav = [
  { href: "/admin", label: "工作台" },
  { href: "/admin/customers", label: "客户管理" },
  { href: "/admin/receiving", label: "收货作业" },
  { href: "/admin/shipping", label: "出库作业" },
  { href: "/admin/inventory", label: "库存管理" },
  { href: "/admin/finance", label: "财务管理" },
  { href: "/admin/announcements", label: "公告管理" },
  { href: "/admin/storage", label: "仓租策略" },
  { href: "/admin/settings", label: "系统设置" },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();
  return (
    <AppShell title="仓库管理员" nav={nav}>
      {children}
    </AppShell>
  );
}
