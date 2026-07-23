import { getServerSession } from "next-auth";
import { jsonError, jsonOk } from "@/lib/api";
import { authOptions } from "@/lib/auth";
import { nextCustomerCode } from "@/lib/order-no";
import { prisma } from "@/lib/prisma";

export async function POST(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin") return jsonError("无权限", 403);

  const customer = await prisma.customer.findUnique({ where: { id: params.id } });
  if (!customer) return jsonError("客户不存在", 404);
  if (customer.status === "active" && customer.code) {
    return jsonOk(customer);
  }

  const code = customer.code || (await nextCustomerCode());
  const updated = await prisma.customer.update({
    where: { id: customer.id },
    data: { status: "active", code },
  });
  return jsonOk(updated);
}
