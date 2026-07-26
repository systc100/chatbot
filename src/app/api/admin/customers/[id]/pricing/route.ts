import { getServerSession } from "next-auth";
import { z } from "zod";
import { jsonError, jsonOk } from "@/lib/api";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  unitPriceCents: z.number().int().nullable(),
  creditLimitCents: z.number().int().min(0),
  storageBillingEnabled: z.boolean().optional(),
  storageStrategyId: z.string().nullable().optional(),
});

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin") return jsonError("无权限", 403);
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return jsonError("参数错误");

  if (parsed.data.storageStrategyId) {
    const strategy = await prisma.storageFeeStrategy.findUnique({
      where: { id: parsed.data.storageStrategyId },
    });
    if (!strategy) return jsonError("仓租策略不存在");
  }

  const updated = await prisma.customer.update({
    where: { id: params.id },
    data: {
      unitPriceCents: parsed.data.unitPriceCents,
      creditLimitCents: parsed.data.creditLimitCents,
      ...(parsed.data.storageBillingEnabled !== undefined
        ? { storageBillingEnabled: parsed.data.storageBillingEnabled }
        : {}),
      ...(parsed.data.storageStrategyId !== undefined
        ? { storageStrategyId: parsed.data.storageStrategyId }
        : {}),
    },
  });
  return jsonOk(updated);
}
