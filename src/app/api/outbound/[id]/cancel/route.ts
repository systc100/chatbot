import { getServerSession } from "next-auth";
import { jsonError, jsonOk } from "@/lib/api";
import { authOptions } from "@/lib/auth";
import { cancelOutbound } from "@/lib/wms";

export async function POST(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.customerId) return jsonError("未登录", 401);
  try {
    const order = await cancelOutbound(params.id, session.user.customerId);
    return jsonOk(order);
  } catch (e) {
    return jsonError(e instanceof Error ? e.message : "取消失败");
  }
}
