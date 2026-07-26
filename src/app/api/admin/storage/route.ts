import { getServerSession } from "next-auth";
import { z } from "zod";
import { jsonError, jsonOk } from "@/lib/api";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const tierSchema = z.object({
  minDays: z.number().int().min(0),
  maxDays: z.number().int().min(0).nullable(),
  unitPriceCents: z.number().int().min(0),
});

const schema = z.object({
  name: z.string().min(1),
  type: z.string().default("dropship"),
  currency: z.string().default("USD"),
  billingUnit: z.string().default("m3_day"),
  volumeRounding: z.enum(["none", "ceil_0_01", "ceil_0_001"]).default("none"),
  rentFreeType: z.enum(["none", "first_n_days"]).default("none"),
  rentFreeDays: z.number().int().min(0).default(0),
  surchargeType: z.enum(["none", "peak_season"]).default("none"),
  surchargeCents: z.number().int().min(0).default(0),
  minSkuVolumeM3: z.number().min(0).default(0),
  billingMode: z.string().default("unified"),
  enabled: z.boolean().default(true),
  note: z.string().optional(),
  tiers: z.array(tierSchema).min(1),
});

export async function GET() {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin") return jsonError("无权限", 403);
  const rows = await prisma.storageFeeStrategy.findMany({
    include: { tiers: { orderBy: { sortOrder: "asc" } }, customers: true },
    orderBy: { updatedAt: "desc" },
  });
  return jsonOk(rows);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin") return jsonError("无权限", 403);
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return jsonError("参数错误");

  const row = await prisma.storageFeeStrategy.create({
    data: {
      name: parsed.data.name,
      type: parsed.data.type,
      currency: parsed.data.currency,
      billingUnit: parsed.data.billingUnit,
      volumeRounding: parsed.data.volumeRounding,
      rentFreeType: parsed.data.rentFreeType,
      rentFreeDays: parsed.data.rentFreeDays,
      surchargeType: parsed.data.surchargeType,
      surchargeCents: parsed.data.surchargeCents,
      minSkuVolumeM3: parsed.data.minSkuVolumeM3,
      billingMode: parsed.data.billingMode,
      enabled: parsed.data.enabled,
      note: parsed.data.note,
      tiers: {
        create: parsed.data.tiers.map((t, i) => ({
          minDays: t.minDays,
          maxDays: t.maxDays,
          unitPriceCents: t.unitPriceCents,
          sortOrder: i,
        })),
      },
    },
    include: { tiers: true },
  });
  return jsonOk(row);
}
