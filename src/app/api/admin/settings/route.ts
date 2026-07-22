import { getServerSession } from "next-auth";
import { z } from "zod";
import { jsonError, jsonOk } from "@/lib/api";
import { authOptions } from "@/lib/auth";
import { setSetting, SETTING_KEYS } from "@/lib/settings";

const schema = z.object({
  defaultUnitPriceCents: z.number().int().positive(),
  registrationEnabled: z.boolean(),
});

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin") return jsonError("无权限", 403);
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return jsonError("参数错误");

  await setSetting(
    SETTING_KEYS.DEFAULT_UNIT_PRICE_CENTS,
    String(parsed.data.defaultUnitPriceCents)
  );
  await setSetting(
    SETTING_KEYS.REGISTRATION_ENABLED,
    parsed.data.registrationEnabled ? "true" : "false"
  );
  return jsonOk({ ok: true });
}
