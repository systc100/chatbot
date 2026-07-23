import { getServerSession } from "next-auth";
import { z } from "zod";
import { jsonError, jsonOk } from "@/lib/api";
import { authOptions } from "@/lib/auth";
import { adjustInventory } from "@/lib/wms";

const schema = z.object({
  customerId: z.string(),
  skuId: z.string(),
  field: z.enum(["availableQty", "defectiveQty"]),
  delta: z.number().int(),
  note: z.string().min(1),
});

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin") return jsonError("无权限", 403);
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return jsonError("参数错误");
  try {
    const log = await adjustInventory(parsed.data);
    return jsonOk(log);
  } catch (e) {
    return jsonError(e instanceof Error ? e.message : "调整失败");
  }
}
