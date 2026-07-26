"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

type Values = {
  title: string;
  content: string;
  displayType: "banner" | "popup" | "both";
  status: "draft" | "published" | "archived";
  startsAt: string;
  endsAt: string;
};

export function AnnouncementForm({
  initial,
  id,
}: {
  initial?: Partial<Values>;
  id?: string;
}) {
  const router = useRouter();
  const [form, setForm] = useState<Values>({
    title: initial?.title || "",
    content: initial?.content || "",
    displayType: initial?.displayType || "banner",
    status: initial?.status || "published",
    startsAt: initial?.startsAt || "",
    endsAt: initial?.endsAt || "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch(
      id ? `/api/admin/announcements/${id}` : "/api/admin/announcements",
      {
        method: id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          startsAt: form.startsAt || null,
          endsAt: form.endsAt || null,
        }),
      }
    );
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "保存失败");
      return;
    }
    router.push("/admin/announcements");
    router.refresh();
  }

  async function onDelete() {
    if (!id || !confirm("确认删除该公告？")) return;
    const res = await fetch(`/api/admin/announcements/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error || "删除失败");
      return;
    }
    router.push("/admin/announcements");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="card-panel max-w-2xl space-y-4">
      <div>
        <label className="label">标题</label>
        <input
          className="input"
          required
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />
      </div>
      <div>
        <label className="label">内容</label>
        <textarea
          className="input min-h-[120px]"
          required
          value={form.content}
          onChange={(e) => setForm({ ...form, content: e.target.value })}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">展示方式</label>
          <select
            className="input"
            value={form.displayType}
            onChange={(e) =>
              setForm({
                ...form,
                displayType: e.target.value as Values["displayType"],
              })
            }
          >
            <option value="banner">顶部横幅</option>
            <option value="popup">弹窗</option>
            <option value="both">横幅 + 弹窗</option>
          </select>
        </div>
        <div>
          <label className="label">状态</label>
          <select
            className="input"
            value={form.status}
            onChange={(e) =>
              setForm({ ...form, status: e.target.value as Values["status"] })
            }
          >
            <option value="draft">草稿</option>
            <option value="published">已发布</option>
            <option value="archived">已归档</option>
          </select>
        </div>
        <div>
          <label className="label">开始日期（可选）</label>
          <input
            className="input"
            type="date"
            value={form.startsAt}
            onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
          />
        </div>
        <div>
          <label className="label">结束日期（可选）</label>
          <input
            className="input"
            type="date"
            value={form.endsAt}
            onChange={(e) => setForm({ ...form, endsAt: e.target.value })}
          />
        </div>
      </div>
      {error ? (
        <p className="text-sm" style={{ color: "var(--danger)" }}>
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button className="btn-primary" disabled={loading}>
          {loading ? "保存中..." : "保存"}
        </button>
        {id ? (
          <button type="button" className="btn-danger" onClick={onDelete}>
            删除
          </button>
        ) : null}
      </div>
    </form>
  );
}
