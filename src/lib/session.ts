import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "./auth";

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
  if (session.user.customerStatus === "pending") redirect("/pending");
  if (!session.user.customerId) redirect("/login");
  return session;
}

export function assertCustomerId(
  sessionCustomerId: string | null | undefined,
  resourceCustomerId: string
) {
  if (!sessionCustomerId || sessionCustomerId !== resourceCustomerId) {
    throw new Error("FORBIDDEN");
  }
}
