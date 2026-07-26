import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { AnnouncementForm } from "../announcement-form";

export default async function EditAnnouncementPage({
  params,
}: {
  params: { id: string };
}) {
  await requireAdmin();
  const row = await prisma.announcement.findUnique({ where: { id: params.id } });
  if (!row) notFound();

  return (
    <div>
      <div className="mb-6">
        <Link
          href="/admin/announcements"
          className="text-sm underline"
          style={{ color: "var(--brand)" }}
        >
          ← 返回列表
        </Link>
        <h1 className="page-title mt-2">编辑公告</h1>
      </div>
      <AnnouncementForm
        id={row.id}
        initial={{
          title: row.title,
          content: row.content,
          displayType: row.displayType as "banner" | "popup" | "both",
          status: row.status as "draft" | "published" | "archived",
          startsAt: row.startsAt ? row.startsAt.toISOString().slice(0, 10) : "",
          endsAt: row.endsAt ? row.endsAt.toISOString().slice(0, 10) : "",
        }}
      />
    </div>
  );
}
