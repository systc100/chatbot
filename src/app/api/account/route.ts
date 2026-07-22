import { getServerSession } from "next-auth";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { jsonError, jsonOk } from "@/lib/api";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  name: z.string().min(1),
  contact: z.string().min(1),
  phone: z.string().optional(),
  wechat: z.string().optional(),
  password: z.string().min(6).optional(),
});

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.customerId) return jsonError("未登录", 401);
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return jsonError("参数错误");

  await prisma.customer.update({
    where: { id: session.user.customerId },
    data: {
      name: parsed.data.name,
      contact: parsed.data.contact,
      phone: parsed.data.phone || null,
      wechat: parsed.data.wechat || null,
    },
  });

  if (parsed.data.password) {
    await prisma.user.update({
      where: { id: session.user.id },
      data: { passwordHash: await bcrypt.hash(parsed.data.password, 10) },
    });
  }

  return jsonOk({ ok: true });
}
