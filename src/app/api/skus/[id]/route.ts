import { getServerSession } from "next-auth";
import { z } from "zod";
import { jsonError, jsonOk } from "@/lib/api";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  skuCode: z.string().min(1).optional(),
  nameCn: z.string().min(1).optional(),
  nameEn: z.string().nullable().optional(),
  weightG: z.number().int().nullable().optional(),
  lengthCm: z.number().nullable().optional(),
  widthCm: z.number().nullable().optional(),
  heightCm: z.number().nullable().optional(),
  declareName: z.string().nullable().optional(),
  declareValueCents: z.number().int().nullable().optional(),
  barcode: z.string().nullable().optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.customerId) return jsonError("未登录", 401);
  const existing = await prisma.sku.findFirst({
    where: { id: params.id, customerId: session.user.customerId },
  });
  if (!existing) return jsonError("不存在", 404);
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return jsonError("参数错误");

  const sku = await prisma.sku.update({
    where: { id: existing.id },
    data: {
      nameCn: parsed.data.nameCn,
      nameEn: parsed.data.nameEn,
      weightG: parsed.data.weightG,
      lengthCm: parsed.data.lengthCm,
      widthCm: parsed.data.widthCm,
      heightCm: parsed.data.heightCm,
      declareName: parsed.data.declareName,
      declareValueCents: parsed.data.declareValueCents,
      barcode: parsed.data.barcode,
    },
  });
  return jsonOk(sku);
}
