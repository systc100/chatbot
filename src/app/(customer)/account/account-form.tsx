"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export function AccountForm({
  initial,
}: {
  initial: { name: string; contact: string; phone: string; wechat: string };
}) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMsg("");
    const res = await fetch("/api/account", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, password: password || undefined }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "保存失败");
      return;
    }
    setMsg("已保存");
    setPassword("");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="card-panel max-w-xl space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label">公司/店铺名</label>
          <input
            className="input"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </div>
        <div>
          <label className="label">联系人</label>
          <input
            className="input"
            required
            value={form.contact}
            onChange={(e) => setForm({ ...form, contact: e.target.value })}
          />
        </div>
        <div>
          <label className="label">电话</label>
          <input
            className="input"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label">微信号</label>
          <input
            className="input"
            value={form.wechat}
            onChange={(e) => setForm({ ...form, wechat: e.target.value })}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label">修改密码（可选）</label>
          <input
            className="input"
            type="password"
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="留空则不修改"
          />
        </div>
      </div>
      {error ? (
        <p className="text-sm" style={{ color: "var(--danger)" }}>
          {error}
        </p>
      ) : null}
      {msg ? (
        <p className="text-sm" style={{ color: "var(--ok)" }}>
          {msg}
        </p>
      ) : null}
      <button className="btn-primary" disabled={loading}>
        {loading ? "保存中..." : "保存"}
      </button>
    </form>
  );
}
