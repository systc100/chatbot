import { getServerSession } from "next-auth";
import { z } from "zod";
import { jsonError, jsonOk } from "@/lib/api";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { confirmInboundPutaway } from "@/lib/wms";

const schema = z.object({
  putaway: z.boolean().default(false),
  items: z.array(
    z.object({
      id: z.string(),
      receivedQty: z.number().int().min(0),
      damagedQty: z.number().int().min(0),
    })
  ),
});

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin") return jsonError("无权限", 403);
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return jsonError("参数错误");

  const order = await prisma.inboundOrder.findUnique({
    where: { id: params.id },
  });
  if (!order) return jsonError("入库单不存在", 404);
  if (order.status === "done" || order.status === "discrepancy") {
    return jsonError("入库单已完成");
  }

  await prisma.$transaction(
    parsed.data.items.map((item) =>
      prisma.inboundItem.update({
        where: { id: item.id },
        data: {
          receivedQty: item.receivedQty,
          damagedQty: item.damagedQty,
        },
      })
    )
  );

  await prisma.inboundOrder.update({
    where: { id: order.id },
    data: { status: "receiving" },
  });

  if (parsed.data.putaway) {
    try {
      const result = await confirmInboundPutaway(order.id);
      return jsonOk(result);
    } catch (e) {
      return jsonError(e instanceof Error ? e.message : "上架失败");
    }
  }

  return jsonOk({ ok: true });
}
