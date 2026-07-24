import { getServerSession } from "next-auth";
import { z } from "zod";
import { jsonError, jsonOk } from "@/lib/api";
import { authOptions } from "@/lib/auth";
import { nextCustomerCode } from "@/lib/order-no";
import { prisma } from "@/lib/prisma";

const schema = z.object({ status: z.enum(["active", "disabled", "pending"]) });

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin") return jsonError("无权限", 403);
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return jsonError("参数错误");

  const customer = await prisma.customer.findUnique({
    where: { id: params.id },
  });
  if (!customer) return jsonError("客户不存在", 404);

  // 启用时若还没有客户编码，自动分配（避免只点「启用」导致无法下单）
  let code = customer.code;
  if (parsed.data.status === "active" && !code) {
    code = await nextCustomerCode();
  }

  const updated = await prisma.customer.update({
    where: { id: params.id },
    data: {
      status: parsed.data.status,
      ...(code ? { code } : {}),
    },
  });
  return jsonOk(updated);
}
