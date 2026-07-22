import Link from "next/link";
import { requireSession } from "@/lib/session";

export default async function PendingPage() {
  const session = await requireSession();
  if (session.user.role === "admin") {
    return null;
  }
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="card-panel max-w-md text-center">
        <h1 className="text-xl font-semibold">账号待审核</h1>
        <p className="mt-3 text-sm" style={{ color: "var(--muted)" }}>
          您好{session.user.customerName ? `，${session.user.customerName}` : ""}。管理员审核通过后即可使用系统。
        </p>
        <Link href="/login" className="btn-secondary mt-6 inline-flex">
          返回登录
        </Link>
      </div>
    </div>
  );
}
