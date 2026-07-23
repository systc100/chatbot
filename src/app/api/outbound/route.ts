import { getServerSession } from "next-auth";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { z } from "zod";
import { jsonError, jsonOk } from "@/lib/api";
import { authOptions } from "@/lib/auth";
import { nextOutboundOrderNo } from "@/lib/order-no";
import { createOutboundWithLock } from "@/lib/wms";

const payloadSchema = z.object({
  recipientName: z.string().min(1),
  phone: z.string().optional(),
  country: z.string().optional(),
  state: z.string().optional(),
  city: z.string().optional(),
  zip: z.string().optional(),
  address: z.string().min(1),
  trackingNo: z.string().optional(),
  note: z.string().optional(),
  items: z
    .array(z.object({ skuId: z.string(), qty: z.number().int().positive() }))
    .min(1),
});

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.customerId || !session.user.customerCode) {
    return jsonError("未登录或未开通", 401);
  }

  const form = await req.formData();
  const raw = form.get("payload");
  const label = form.get("label");
  if (typeof raw !== "string") return jsonError("缺少订单数据");
  if (!(label instanceof File)) return jsonError("请上传面单 PDF");

  const parsed = payloadSchema.safeParse(JSON.parse(raw));
  if (!parsed.success) return jsonError("参数错误");

  const uploadRoot = process.env.UPLOAD_DIR || "./uploads";
  const dir = path.join(uploadRoot, "labels");
  await mkdir(dir, { recursive: true });
  const filename = `${Date.now()}-${label.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const full = path.join(dir, filename);
  await writeFile(full, Buffer.from(await label.arrayBuffer()));
  const labelFileUrl = `/uploads/labels/${filename}`;

  try {
    const orderNo = await nextOutboundOrderNo(session.user.customerCode);
    const order = await createOutboundWithLock({
      customerId: session.user.customerId,
      orderNo,
      ...parsed.data,
      labelFileUrl,
    });
    return jsonOk(order);
  } catch (e) {
    return jsonError(e instanceof Error ? e.message : "创建失败");
  }
}
