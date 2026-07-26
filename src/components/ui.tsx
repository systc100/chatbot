"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";

type NavItem = { href: string; label: string };

export function AppShell({
  title,
  subtitle,
  nav,
  children,
}: {
  title: string;
  subtitle?: string;
  nav: NavItem[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen md:flex">
      <aside
        className="w-full shrink-0 px-4 py-5 md:min-h-screen md:w-60"
        style={{ background: "var(--sidebar)", color: "var(--sidebar-ink)" }}
      >
        <div className="mb-6 px-2">
          <div className="text-lg font-semibold text-white">海外仓 WMS</div>
          <div className="mt-1 text-xs opacity-70">{title}</div>
        </div>
        <nav className="flex flex-wrap gap-1 md:flex-col">
          {nav.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-md px-3 py-2 text-sm ${
                  active ? "bg-white/15 text-white" : "hover:bg-white/10"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="mt-6 px-3 text-sm opacity-70 hover:opacity-100"
        >
          退出登录
        </button>
      </aside>
      <main className="flex-1 p-4 md:p-8">
        {subtitle ? (
          <div className="mb-6">
            <h1 className="page-title">{subtitle}</h1>
          </div>
        ) : null}
        {children}
      </main>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    pending: { label: "待处理", cls: "bg-amber-100 text-amber-800" },
    arrived: { label: "已到仓", cls: "bg-sky-100 text-sky-800" },
    receiving: { label: "收货中", cls: "bg-sky-100 text-sky-800" },
    done: { label: "已完成", cls: "bg-emerald-100 text-emerald-800" },
    discrepancy: { label: "有差异", cls: "bg-orange-100 text-orange-800" },
    processing: { label: "处理中", cls: "bg-sky-100 text-sky-800" },
    shipped: { label: "已发货", cls: "bg-emerald-100 text-emerald-800" },
    cancelled: { label: "已取消", cls: "bg-slate-200 text-slate-700" },
    exception: { label: "异常", cls: "bg-red-100 text-red-800" },
    active: { label: "已开通", cls: "bg-emerald-100 text-emerald-800" },
    disabled: { label: "已禁用", cls: "bg-red-100 text-red-800" },
    draft: { label: "草稿", cls: "bg-slate-100 text-slate-700" },
    published: { label: "已发布", cls: "bg-emerald-100 text-emerald-800" },
    archived: { label: "已归档", cls: "bg-slate-200 text-slate-700" },
  };
  const conf = map[status] || { label: status, cls: "bg-slate-100 text-slate-700" };
  return <span className={`badge ${conf.cls}`}>{conf.label}</span>;
}

export function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="card-panel">
      <div className="text-sm" style={{ color: "var(--muted)" }}>
        {label}
      </div>
      <div className="mt-2 text-2xl font-semibold">{value}</div>
      {hint ? (
        <div className="mt-1 text-xs" style={{ color: "var(--muted)" }}>
          {hint}
        </div>
      ) : null}
    </div>
  );
}

export function EmptyState({ text }: { text: string }) {
  return (
    <div className="py-10 text-center text-sm" style={{ color: "var(--muted)" }}>
      {text}
    </div>
  );
}
