import Link from "next/link";
import { AnnouncementForm } from "../announcement-form";

export default function NewAnnouncementPage() {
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
        <h1 className="page-title mt-2">发布公告</h1>
      </div>
      <AnnouncementForm />
    </div>
  );
}
