"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });
    setLoading(false);
    if (res?.error) {
      setError("邮箱或密码错误，或账号未开通");
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <div
      className="flex min-h-screen items-center justify-center px-4"
      style={{
        background:
          "radial-gradient(circle at top left, #d9ecec 0%, #f3f5f7 45%, #e8eef2 100%)",
      }}
    >
      <div className="w-full max-w-md rounded-xl border bg-white p-8 shadow-sm" style={{ borderColor: "var(--line)" }}>
        <div className="mb-6">
          <div className="text-sm font-medium" style={{ color: "var(--brand)" }}>
            海外仓管理系统
          </div>
          <h1 className="mt-2 text-2xl font-semibold">登录</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
            仓库方与货主共用入口，按角色进入对应工作台
          </p>
        </div>
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="label">邮箱</label>
            <input
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="label">密码</label>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {error ? (
            <p className="text-sm" style={{ color: "var(--danger)" }}>
              {error}
            </p>
          ) : null}
          <button className="btn-primary w-full" disabled={loading}>
            {loading ? "登录中..." : "登录"}
          </button>
        </form>
        <p className="mt-4 text-sm" style={{ color: "var(--muted)" }}>
          还没有账号？{" "}
          <Link href="/register" className="underline" style={{ color: "var(--brand)" }}>
            注册成为货主
          </Link>
        </p>
        <div className="mt-6 rounded-md bg-slate-50 p-3 text-xs leading-5" style={{ color: "var(--muted)" }}>
          演示账号：admin@wms.local / admin123
          <br />
          货主：seller-a@example.com / customer123
        </div>
      </div>
    </div>
  );
}
