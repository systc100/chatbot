"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    email: "",
    password: "",
    name: "",
    contact: "",
    phone: "",
    wechat: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "注册失败");
      return;
    }
    router.push("/login?registered=1");
  }

  return (
    <div
      className="flex min-h-screen items-center justify-center px-4 py-8"
      style={{
        background:
          "radial-gradient(circle at top right, #d9ecec 0%, #f3f5f7 45%, #e8eef2 100%)",
      }}
    >
      <div className="w-full max-w-lg rounded-xl border bg-white p-8 shadow-sm" style={{ borderColor: "var(--line)" }}>
        <div className="mb-6">
          <div className="text-sm font-medium" style={{ color: "var(--brand)" }}>
            海外仓管理系统
          </div>
          <h1 className="mt-2 text-2xl font-semibold">货主注册</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
            提交后需管理员审核通过才能使用
          </p>
        </div>
        <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label">邮箱</label>
            <input
              className="input"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label">密码</label>
            <input
              className="input"
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>
          <div>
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
          <div>
            <label className="label">微信号</label>
            <input
              className="input"
              value={form.wechat}
              onChange={(e) => setForm({ ...form, wechat: e.target.value })}
            />
          </div>
          {error ? (
            <p className="sm:col-span-2 text-sm" style={{ color: "var(--danger)" }}>
              {error}
            </p>
          ) : null}
          <button className="btn-primary sm:col-span-2" disabled={loading}>
            {loading ? "提交中..." : "提交注册"}
          </button>
        </form>
        <p className="mt-4 text-sm" style={{ color: "var(--muted)" }}>
          已有账号？{" "}
          <Link href="/login" className="underline" style={{ color: "var(--brand)" }}>
            去登录
          </Link>
        </p>
      </div>
    </div>
  );
}
