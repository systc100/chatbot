"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

type SkuFormValues = {
  skuCode: string;
  nameCn: string;
  nameEn: string;
  weightG: string;
  lengthCm: string;
  widthCm: string;
  heightCm: string;
  declareName: string;
  declareValueCents: string;
  barcode: string;
};

export function SkuForm({
  initial,
  skuId,
}: {
  initial?: Partial<SkuFormValues>;
  skuId?: string;
}) {
  const router = useRouter();
  const [form, setForm] = useState<SkuFormValues>({
    skuCode: initial?.skuCode || "",
    nameCn: initial?.nameCn || "",
    nameEn: initial?.nameEn || "",
    weightG: initial?.weightG || "",
    lengthCm: initial?.lengthCm || "",
    widthCm: initial?.widthCm || "",
    heightCm: initial?.heightCm || "",
    declareName: initial?.declareName || "",
    declareValueCents: initial?.declareValueCents || "",
    barcode: initial?.barcode || "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const payload = {
      skuCode: form.skuCode.trim(),
      nameCn: form.nameCn.trim(),
      nameEn: form.nameEn.trim() || null,
      weightG: form.weightG ? parseInt(form.weightG, 10) : null,
      lengthCm: form.lengthCm ? parseFloat(form.lengthCm) : null,
      widthCm: form.widthCm ? parseFloat(form.widthCm) : null,
      heightCm: form.heightCm ? parseFloat(form.heightCm) : null,
      declareName: form.declareName.trim() || null,
      declareValueCents: form.declareValueCents
        ? Math.round(parseFloat(form.declareValueCents) * 100)
        : null,
      barcode: form.barcode.trim() || form.skuCode.trim(),
    };
    const res = await fetch(skuId ? `/api/skus/${skuId}` : "/api/skus", {
      method: skuId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "保存失败");
      return;
    }
    router.push("/skus");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="card-panel max-w-2xl space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">SKU 编码</label>
          <input
            className="input"
            required
            disabled={!!skuId}
            value={form.skuCode}
            onChange={(e) => setForm({ ...form, skuCode: e.target.value })}
          />
        </div>
        <div>
          <label className="label">条形码</label>
          <input
            className="input"
            value={form.barcode}
            placeholder="默认与 SKU 相同"
            onChange={(e) => setForm({ ...form, barcode: e.target.value })}
          />
        </div>
        <div>
          <label className="label">中文名</label>
          <input
            className="input"
            required
            value={form.nameCn}
            onChange={(e) => setForm({ ...form, nameCn: e.target.value })}
          />
        </div>
        <div>
          <label className="label">英文名</label>
          <input
            className="input"
            value={form.nameEn}
            onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
          />
        </div>
        <div>
          <label className="label">重量 (g)</label>
          <input
            className="input"
            type="number"
            value={form.weightG}
            onChange={(e) => setForm({ ...form, weightG: e.target.value })}
          />
        </div>
        <div>
          <label className="label">申报价值 (USD)</label>
          <input
            className="input"
            type="number"
            step="0.01"
            value={form.declareValueCents}
            onChange={(e) =>
              setForm({ ...form, declareValueCents: e.target.value })
            }
          />
        </div>
        <div>
          <label className="label">长 (cm)</label>
          <input
            className="input"
            type="number"
            step="0.01"
            value={form.lengthCm}
            onChange={(e) => setForm({ ...form, lengthCm: e.target.value })}
          />
        </div>
        <div>
          <label className="label">宽 (cm)</label>
          <input
            className="input"
            type="number"
            step="0.01"
            value={form.widthCm}
            onChange={(e) => setForm({ ...form, widthCm: e.target.value })}
          />
        </div>
        <div>
          <label className="label">高 (cm)</label>
          <input
            className="input"
            type="number"
            step="0.01"
            value={form.heightCm}
            onChange={(e) => setForm({ ...form, heightCm: e.target.value })}
          />
        </div>
        <div className="sm:col-span-2 text-xs" style={{ color: "var(--muted)" }}>
          长宽高用于可选仓租（体积 m³）计算；按件收费不依赖尺寸。
        </div>
        <div className="sm:col-span-2">
          <label className="label">申报名称</label>
          <input
            className="input"
            value={form.declareName}
            onChange={(e) => setForm({ ...form, declareName: e.target.value })}
          />
        </div>
      </div>
      {error ? (
        <p className="text-sm" style={{ color: "var(--danger)" }}>
          {error}
        </p>
      ) : null}
      <button className="btn-primary" disabled={loading}>
        {loading ? "保存中..." : "保存"}
      </button>
    </form>
  );
}
