import { getServerSession } from "next-auth";
import { z } from "zod";
import { jsonError, jsonOk } from "@/lib/api";
import { authOptions } from "@/lib/auth";
import { rechargeCustomer } from "@/lib/wms";

const schema = z.object({
  amountCents: z.number().int().positive(),
  note: z.string().optional(),
});

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin") return jsonError("无权限", 403);
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return jsonError("参数错误");

  try {
    const tx = await rechargeCustomer({
      customerId: params.id,
      amountCents: parsed.data.amountCents,
      note: parsed.data.note,
      operatorId: session.user.id,
    });
    return jsonOk(tx);
  } catch (e) {
    return jsonError(e instanceof Error ? e.message : "充值失败");
  }
}
