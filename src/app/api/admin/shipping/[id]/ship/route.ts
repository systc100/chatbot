import { getServerSession } from "next-auth";
import { z } from "zod";
import { jsonError, jsonOk } from "@/lib/api";
import { authOptions } from "@/lib/auth";
import { shipOutbound } from "@/lib/wms";

const schema = z.object({ trackingNo: z.string().optional() });

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin") return jsonError("无权限", 403);
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return jsonError("参数错误");

  try {
    const order = await shipOutbound({
      orderId: params.id,
      trackingNo: parsed.data.trackingNo,
      operatorId: session.user.id,
    });
    return jsonOk(order);
  } catch (e) {
    return jsonError(e instanceof Error ? e.message : "发货失败");
  }
}
