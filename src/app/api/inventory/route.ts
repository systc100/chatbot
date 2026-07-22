import { getServerSession } from "next-auth";
import { jsonError, jsonOk } from "@/lib/api";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return jsonError("未登录", 401);

  if (session.user.role === "admin") {
    const rows = await prisma.inventory.findMany({
      include: { sku: true, customer: true },
      orderBy: { updatedAt: "desc" },
    });
    return jsonOk(rows);
  }

  if (!session.user.customerId) return jsonError("未登录", 401);
  const rows = await prisma.inventory.findMany({
    where: { customerId: session.user.customerId },
    include: { sku: true },
  });
  return jsonOk(rows);
}
