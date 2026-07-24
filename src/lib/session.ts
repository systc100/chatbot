import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import type { Customer } from "@prisma/client";
import { authOptions } from "./auth";
import { prisma } from "./prisma";

export async function getSession() {
  return getServerSession(authOptions);
}

export async function requireSession() {
  const session = await getSession();
  if (!session?.user) redirect("/login");
  return session;
}

export async function requireAdmin() {
  const session = await requireSession();
  if (session.user.role !== "admin") redirect("/dashboard");
  return session;
}

export async function requireCustomer() {
  const session = await requireSession();
  if (session.user.role !== "customer") redirect("/admin");
  if (!session.user.customerId) redirect("/login");

  // 以数据库为准，避免审核后会话未刷新
  const customer = await prisma.customer.findUnique({
    where: { id: session.user.customerId },
  });
  if (!customer || customer.status === "disabled") redirect("/login");
  if (customer.status === "pending") redirect("/pending");

  session.user.customerStatus = customer.status;
  session.user.customerCode = customer.code;
  session.user.customerName = customer.name;
  return session;
}

/** API 用：返回已开通且有客户编码的货主，否则 null */
export async function getActiveCustomer(): Promise<{
  userId: string;
  customer: Customer & { code: string };
} | null> {
  const session = await getSession();
  if (!session?.user?.customerId || session.user.role !== "customer") {
    return null;
  }
  const customer = await prisma.customer.findUnique({
    where: { id: session.user.customerId },
  });
  if (!customer || customer.status !== "active" || !customer.code) {
    return null;
  }
  return {
    userId: session.user.id,
    customer: customer as Customer & { code: string },
  };
}

export function assertCustomerId(
  sessionCustomerId: string | null | undefined,
  resourceCustomerId: string
) {
  if (!sessionCustomerId || sessionCustomerId !== resourceCustomerId) {
    throw new Error("FORBIDDEN");
  }
}
