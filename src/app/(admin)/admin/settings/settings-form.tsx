"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function SettingsForm({
  defaultUnitPriceCents,
  registrationEnabled,
}: {
  defaultUnitPriceCents: number;
  registrationEnabled: boolean;
}) {
  const router = useRouter();
  const [price, setPrice] = useState((defaultUnitPriceCents / 100).toString());
  const [enabled, setEnabled] = useState(registrationEnabled);
  const [msg, setMsg] = useState("");

  async function save() {
    setMsg("");
    const res = await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        defaultUnitPriceCents: Math.round(parseFloat(price || "0") * 100),
        registrationEnabled: enabled,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "保存失败");
      return;
    }
    setMsg("已保存");
    router.refresh();
  }

  return (
    <div className="card-panel max-w-lg space-y-4">
      <div>
        <label className="label">全局默认单件操作费 (USD)</label>
        <input
          className="input"
          type="number"
          step="0.01"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
        />
        开放货主注册
      </label>
      <button className="btn-primary" onClick={save}>
        保存设置
      </button>
      {msg ? (
        <p className="text-sm" style={{ color: "var(--brand)" }}>
          {msg}
        </p>
      ) : null}
    </div>
  );
}
