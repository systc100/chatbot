import { getServerSession } from "next-auth";
import { jsonError, jsonOk } from "@/lib/api";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin") return jsonError("无权限", 403);
  const order = await prisma.outboundOrder.findUnique({ where: { id: params.id } });
  if (!order) return jsonError("订单不存在", 404);
  if (order.status !== "pending") return jsonError("仅待处理可标记处理中");
  const updated = await prisma.outboundOrder.update({
    where: { id: order.id },
    data: { status: "processing" },
  });
  return jsonOk(updated);
}
