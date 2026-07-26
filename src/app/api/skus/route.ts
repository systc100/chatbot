import { getServerSession } from "next-auth";
import { z } from "zod";
import { jsonError, jsonOk } from "@/lib/api";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  skuCode: z.string().min(1),
  nameCn: z.string().min(1),
  nameEn: z.string().nullable().optional(),
  weightG: z.number().int().nullable().optional(),
  lengthCm: z.number().nullable().optional(),
  widthCm: z.number().nullable().optional(),
  heightCm: z.number().nullable().optional(),
  declareName: z.string().nullable().optional(),
  declareValueCents: z.number().int().nullable().optional(),
  barcode: z.string().nullable().optional(),
});

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.customerId) return jsonError("未登录", 401);
  const skus = await prisma.sku.findMany({
    where: { customerId: session.user.customerId },
    orderBy: { skuCode: "asc" },
  });
  return jsonOk(skus);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.customerId) return jsonError("未登录", 401);
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return jsonError("参数错误");

  try {
    const sku = await prisma.sku.create({
      data: {
        customerId: session.user.customerId,
        skuCode: parsed.data.skuCode,
        nameCn: parsed.data.nameCn,
        nameEn: parsed.data.nameEn,
        weightG: parsed.data.weightG,
        lengthCm: parsed.data.lengthCm,
        widthCm: parsed.data.widthCm,
        heightCm: parsed.data.heightCm,
        declareName: parsed.data.declareName,
        declareValueCents: parsed.data.declareValueCents,
        barcode: parsed.data.barcode || parsed.data.skuCode,
      },
    });
    return jsonOk(sku);
  } catch {
    return jsonError("SKU 编码已存在");
  }
}
