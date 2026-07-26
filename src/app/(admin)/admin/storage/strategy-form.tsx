"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

type Tier = {
  minDays: string;
  maxDays: string;
  unitPrice: string;
};

type FormState = {
  name: string;
  currency: string;
  volumeRounding: "none" | "ceil_0_01" | "ceil_0_001";
  rentFreeType: "none" | "first_n_days";
  rentFreeDays: string;
  surchargeType: "none" | "peak_season";
  surcharge: string;
  minSkuVolumeM3: string;
  enabled: boolean;
  note: string;
  tiers: Tier[];
};

const defaultTiers: Tier[] = [
  { minDays: "0", maxDays: "30", unitPrice: "0.50" },
  { minDays: "31", maxDays: "60", unitPrice: "0.80" },
  { minDays: "61", maxDays: "", unitPrice: "1.20" },
];

export function StorageStrategyForm({
  id,
  initial,
}: {
  id?: string;
  initial?: Partial<FormState>;
}) {
  const router = useRouter();
  const [form, setForm] = useState<FormState>({
    name: initial?.name || "",
    currency: initial?.currency || "USD",
    volumeRounding: initial?.volumeRounding || "none",
    rentFreeType: initial?.rentFreeType || "none",
    rentFreeDays: initial?.rentFreeDays || "0",
    surchargeType: initial?.surchargeType || "none",
    surcharge: initial?.surcharge || "0",
    minSkuVolumeM3: initial?.minSkuVolumeM3 || "0",
    enabled: initial?.enabled ?? true,
    note: initial?.note || "",
    tiers: initial?.tiers || defaultTiers,
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const tiers = form.tiers.map((t) => ({
      minDays: parseInt(t.minDays || "0", 10),
      maxDays: t.maxDays === "" ? null : parseInt(t.maxDays, 10),
      unitPriceCents: Math.round(parseFloat(t.unitPrice || "0") * 100),
    }));
    if (tiers.some((t) => Number.isNaN(t.minDays) || Number.isNaN(t.unitPriceCents))) {
      setError("请检查库龄阶梯填写");
      setLoading(false);
      return;
    }

    const payload = {
      name: form.name.trim(),
      type: "dropship",
      currency: form.currency,
      billingUnit: "m3_day",
      volumeRounding: form.volumeRounding,
      rentFreeType: form.rentFreeType,
      rentFreeDays: parseInt(form.rentFreeDays || "0", 10),
      surchargeType: form.surchargeType,
      surchargeCents: Math.round(parseFloat(form.surcharge || "0") * 100),
      minSkuVolumeM3: parseFloat(form.minSkuVolumeM3 || "0"),
      billingMode: "unified",
      enabled: form.enabled,
      note: form.note || undefined,
      tiers,
    };

    const res = await fetch(id ? `/api/admin/storage/${id}` : "/api/admin/storage", {
      method: id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "保存失败");
      return;
    }
    router.push("/admin/storage");
    router.refresh();
  }

  async function onDelete() {
    if (!id || !confirm("确认删除该策略？")) return;
    const res = await fetch(`/api/admin/storage/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "删除失败");
      return;
    }
    router.push("/admin/storage");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="card-panel space-y-4">
        <h2 className="font-medium">基本信息</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="sm:col-span-2 lg:col-span-1">
            <label className="label">策略名称</label>
            <input
              className="input"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <label className="label">类型</label>
            <input className="input" value="一件代发仓租" disabled />
          </div>
          <div>
            <label className="label">货币单位</label>
            <select
              className="input"
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
            >
              <option value="USD">USD</option>
              <option value="CNY">CNY</option>
            </select>
          </div>
          <div>
            <label className="label">计费单位</label>
            <input className="input" value="立方米/天 (m³/Day)" disabled />
          </div>
          <div>
            <label className="label">体积取整</label>
            <select
              className="input"
              value={form.volumeRounding}
              onChange={(e) =>
                setForm({
                  ...form,
                  volumeRounding: e.target.value as FormState["volumeRounding"],
                })
              }
            >
              <option value="none">不取整</option>
              <option value="ceil_0_01">向上取整到 0.01</option>
              <option value="ceil_0_001">向上取整到 0.001</option>
            </select>
          </div>
          <div>
            <label className="label">免租类型</label>
            <select
              className="input"
              value={form.rentFreeType}
              onChange={(e) =>
                setForm({
                  ...form,
                  rentFreeType: e.target.value as FormState["rentFreeType"],
                })
              }
            >
              <option value="none">不免租</option>
              <option value="first_n_days">前 N 天免租</option>
            </select>
          </div>
          {form.rentFreeType === "first_n_days" ? (
            <div>
              <label className="label">免租天数</label>
              <input
                className="input"
                type="number"
                min={0}
                value={form.rentFreeDays}
                onChange={(e) => setForm({ ...form, rentFreeDays: e.target.value })}
              />
            </div>
          ) : null}
          <div>
            <label className="label">附加费</label>
            <select
              className="input"
              value={form.surchargeType}
              onChange={(e) =>
                setForm({
                  ...form,
                  surchargeType: e.target.value as FormState["surchargeType"],
                })
              }
            >
              <option value="none">无附加费</option>
              <option value="peak_season">旺季附加</option>
            </select>
          </div>
          {form.surchargeType === "peak_season" ? (
            <div>
              <label className="label">旺季附加单价 ({form.currency}/m³/天)</label>
              <input
                className="input"
                type="number"
                step="0.01"
                value={form.surcharge}
                onChange={(e) => setForm({ ...form, surcharge: e.target.value })}
              />
            </div>
          ) : null}
          <div>
            <label className="label">单个 SKU 最小计费体积 (m³)</label>
            <input
              className="input"
              type="number"
              step="0.0001"
              value={form.minSkuVolumeM3}
              onChange={(e) => setForm({ ...form, minSkuVolumeM3: e.target.value })}
            />
          </div>
          <div>
            <label className="label">计费模式</label>
            <input className="input" value="统一计费" disabled />
          </div>
          <label className="flex items-end gap-2 pb-2 text-sm">
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
            />
            启用策略
          </label>
        </div>
        <div>
          <label className="label">备注</label>
          <input
            className="input"
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
          />
        </div>
      </div>

      <div className="card-panel space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-medium">计费方式 · 库龄阶梯</h2>
            <p className="text-xs" style={{ color: "var(--muted)" }}>
              计费体积 = 该库龄段内商品总体积（按取整规则）；仓租 = Σ 计费体积 × (单价 + 旺季附加)
            </p>
          </div>
          <button
            type="button"
            className="btn-secondary"
            onClick={() =>
              setForm({
                ...form,
                tiers: [...form.tiers, { minDays: "", maxDays: "", unitPrice: "0" }],
              })
            }
          >
            添加阶梯
          </button>
        </div>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>#</th>
                <th>库龄下限(天)</th>
                <th>库龄上限(天，空=无限)</th>
                <th>单价 ({form.currency}/m³/天)</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {form.tiers.map((t, idx) => (
                <tr key={idx}>
                  <td>{idx + 1}</td>
                  <td>
                    <input
                      className="input"
                      type="number"
                      min={0}
                      value={t.minDays}
                      onChange={(e) => {
                        const tiers = [...form.tiers];
                        tiers[idx] = { ...t, minDays: e.target.value };
                        setForm({ ...form, tiers });
                      }}
                    />
                  </td>
                  <td>
                    <input
                      className="input"
                      type="number"
                      min={0}
                      value={t.maxDays}
                      placeholder="空=无上限"
                      onChange={(e) => {
                        const tiers = [...form.tiers];
                        tiers[idx] = { ...t, maxDays: e.target.value };
                        setForm({ ...form, tiers });
                      }}
                    />
                  </td>
                  <td>
                    <input
                      className="input"
                      type="number"
                      step="0.01"
                      value={t.unitPrice}
                      onChange={(e) => {
                        const tiers = [...form.tiers];
                        tiers[idx] = { ...t, unitPrice: e.target.value };
                        setForm({ ...form, tiers });
                      }}
                    />
                  </td>
                  <td>
                    <button
                      type="button"
                      className="text-sm underline"
                      style={{ color: "var(--danger)" }}
                      onClick={() =>
                        setForm({
                          ...form,
                          tiers: form.tiers.filter((_, i) => i !== idx),
                        })
                      }
                    >
                      删除
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {error ? (
        <p className="text-sm" style={{ color: "var(--danger)" }}>
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button className="btn-primary" disabled={loading}>
          {loading ? "保存中..." : "保存策略"}
        </button>
        {id ? (
          <button type="button" className="btn-danger" onClick={onDelete}>
            删除策略
          </button>
        ) : null}
      </div>
    </form>
  );
}
