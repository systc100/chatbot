import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/session";
import { AccountForm } from "./account-form";

export default async function AccountPage() {
  const session = await requireCustomer();
  const customer = await prisma.customer.findUniqueOrThrow({
    where: { id: session.user.customerId! },
  });
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: session.user.id },
  });

  return (
    <div>
      <div className="mb-6">
        <h1 className="page-title">账户设置</h1>
        <p className="page-desc">
          客户编码 {customer.code} · 登录邮箱 {user.email}
        </p>
      </div>
      <AccountForm
        initial={{
          name: customer.name,
          contact: customer.contact,
          phone: customer.phone || "",
          wechat: customer.wechat || "",
        }}
      />
    </div>
  );
}
