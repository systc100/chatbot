import Link from "next/link";
import { EmptyState, StatusBadge } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";

export default async function AnnouncementsPage() {
  await requireAdmin();
  const rows = await prisma.announcement.findMany({
    orderBy: { updatedAt: "desc" },
  });

  const displayLabel: Record<string, string> = {
    banner: "顶部横幅",
    popup: "弹窗",
    both: "横幅+弹窗",
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">公告管理</h1>
          <p className="page-desc">发布后显示在客户界面顶部横幅和/或弹窗</p>
        </div>
        <Link href="/admin/announcements/new" className="btn-primary">
          发布公告
        </Link>
      </div>
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>标题</th>
              <th>展示方式</th>
              <th>状态</th>
              <th>有效期</th>
              <th>更新时间</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="font-medium">{r.title}</td>
                <td>{displayLabel[r.displayType] || r.displayType}</td>
                <td>
                  <StatusBadge status={r.status} />
                </td>
                <td className="text-xs">
                  {r.startsAt ? r.startsAt.toLocaleDateString("zh-CN") : "立即"}
                  {" ~ "}
                  {r.endsAt ? r.endsAt.toLocaleDateString("zh-CN") : "长期"}
                </td>
                <td>{r.updatedAt.toLocaleString("zh-CN")}</td>
                <td>
                  <Link
                    href={`/admin/announcements/${r.id}`}
                    className="text-sm underline"
                    style={{ color: "var(--brand)" }}
                  >
                    编辑
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 ? <EmptyState text="暂无公告" /> : null}
      </div>
    </div>
  );
}
