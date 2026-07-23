import { getServerSession } from "next-auth";
import { z } from "zod";
import { jsonError, jsonOk } from "@/lib/api";
import { authOptions } from "@/lib/auth";
import { nextInboundOrderNo } from "@/lib/order-no";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  shippingMethod: z.string().optional(),
  trackingNo: z.string().optional(),
  boxCount: z.number().int().positive().default(1),
  eta: z.string().nullable().optional(),
  note: z.string().optional(),
  items: z
    .array(
      z.object({
        skuId: z.string(),
        expectedQty: z.number().int().positive(),
      })
    )
    .min(1),
});

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.customerId || !session.user.customerCode) {
    return jsonError("未登录或未开通", 401);
  }
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return jsonError("参数错误");

  for (const item of parsed.data.items) {
    const sku = await prisma.sku.findFirst({
      where: { id: item.skuId, customerId: session.user.customerId },
    });
    if (!sku) return jsonError("存在不属于你的 SKU");
  }

  const orderNo = await nextInboundOrderNo(session.user.customerCode);
  const order = await prisma.inboundOrder.create({
    data: {
      orderNo,
      customerId: session.user.customerId,
      status: "pending",
      shippingMethod: parsed.data.shippingMethod,
      trackingNo: parsed.data.trackingNo,
      boxCount: parsed.data.boxCount,
      eta: parsed.data.eta ? new Date(parsed.data.eta) : null,
      note: parsed.data.note,
      items: {
        create: parsed.data.items.map((i) => ({
          skuId: i.skuId,
          expectedQty: i.expectedQty,
        })),
      },
    },
  });
  return jsonOk(order);
}
