import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import {
  getDefaultUnitPriceCents,
  getSetting,
  SETTING_KEYS,
} from "@/lib/settings";
import { SettingsForm } from "./settings-form";

export default async function AdminSettingsPage() {
  await requireAdmin();
  const defaultPrice = await getDefaultUnitPriceCents();
  const registrationEnabled =
    (await getSetting(SETTING_KEYS.REGISTRATION_ENABLED, "true")) === "true";

  // touch prisma so page stays server-consistent
  await prisma.setting.count();

  return (
    <div>
      <div className="mb-6">
        <h1 className="page-title">系统设置</h1>
        <p className="page-desc">全局默认单价与注册开关</p>
      </div>
      <SettingsForm
        defaultUnitPriceCents={defaultPrice}
        registrationEnabled={registrationEnabled}
      />
    </div>
  );
}
