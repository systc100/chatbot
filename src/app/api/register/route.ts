import { jsonError, jsonOk } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { getSetting, SETTING_KEYS } from "@/lib/settings";
import bcrypt from "bcryptjs";
import { z } from "zod";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1),
  contact: z.string().min(1),
  phone: z.string().optional(),
  wechat: z.string().optional(),
});

export async function POST(req: Request) {
  const enabled = await getSetting(SETTING_KEYS.REGISTRATION_ENABLED, "true");
  if (enabled !== "true") return jsonError("当前未开放注册", 403);

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return jsonError("请检查填写内容");

  const email = parsed.data.email.toLowerCase().trim();
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) return jsonError("该邮箱已注册");

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const customer = await prisma.customer.create({
    data: {
      name: parsed.data.name,
      contact: parsed.data.contact,
      phone: parsed.data.phone || null,
      wechat: parsed.data.wechat || null,
      status: "pending",
      users: {
        create: {
          email,
          passwordHash,
          role: "customer",
          status: "active",
        },
      },
    },
  });

  return jsonOk({ id: customer.id, status: "pending" });
}
