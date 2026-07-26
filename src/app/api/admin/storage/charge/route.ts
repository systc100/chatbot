import { getServerSession } from "next-auth";
import { z } from "zod";
import { jsonError, jsonOk } from "@/lib/api";
import { authOptions } from "@/lib/auth";
import { chargeStorageFee, previewStorageFee } from "@/lib/storage";

const schema = z.object({
  customerId: z.string().optional(),
  action: z.enum(["preview", "charge"]).default("preview"),
  force: z.boolean().optional(),
});

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin") return jsonError("无权限", 403);
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return jsonError("参数错误");

  try {
    if (parsed.data.action === "preview") {
      const lines = await previewStorageFee({
        customerId: parsed.data.customerId,
      });
      const total = lines.reduce((s, l) => s + l.feeCents, 0);
      return jsonOk({ lines, totalCents: total });
    }

    const result = await chargeStorageFee({
      customerId: parsed.data.customerId,
      operatorId: session.user.id,
      force: parsed.data.force,
    });
    return jsonOk(result);
  } catch (e) {
    return jsonError(e instanceof Error ? e.message : "操作失败");
  }
}
