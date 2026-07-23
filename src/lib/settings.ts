import { prisma } from "./prisma";

export const SETTING_KEYS = {
  DEFAULT_UNIT_PRICE_CENTS: "default_unit_price_cents",
  REGISTRATION_ENABLED: "registration_enabled",
} as const;

export async function getSetting(key: string, fallback = ""): Promise<string> {
  const row = await prisma.setting.findUnique({ where: { key } });
  return row?.value ?? fallback;
}

export async function setSetting(key: string, value: string): Promise<void> {
  await prisma.setting.upsert({
    where: { key },
    create: { key, value },
    update: { value },
  });
}

export async function getDefaultUnitPriceCents(): Promise<number> {
  const v = await getSetting(SETTING_KEYS.DEFAULT_UNIT_PRICE_CENTS, "80");
  return parseInt(v, 10) || 80;
}

export async function getCustomerUnitPriceCents(
  unitPriceCents: number | null
): Promise<number> {
  if (unitPriceCents != null) return unitPriceCents;
  return getDefaultUnitPriceCents();
}
