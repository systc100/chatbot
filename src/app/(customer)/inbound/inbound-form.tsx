"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

type SkuOption = { id: string; skuCode: string; nameCn: string };
type Line = { skuId: string; expectedQty: string };

export function InboundForm() {
  const router = useRouter();
  const [skus, setSkus] = useState<SkuOption[]>([]);
  const [form, setForm] = useState({
    shippingMethod: "express",
    trackingNo: "",
    boxCount: "1",
    eta: "",
    note: "",
  });
  const [lines, setLines] = useState<Line[]>([{ skuId: "", expectedQty: "1" }]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/skus")
      .then((r) => r.json())
      .then((d) => setSkus(d));
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const items = lines
      .filter((l) => l.skuId && Number(l.expectedQty) > 0)
      .map((l) => ({ skuId: l.skuId, expectedQty: parseInt(l.expectedQty, 10) }));
    if (items.length === 0) {
      setError("请至少添加一行 SKU");
      setLoading(false);
      return;
    }
    const res = await fetch("/api/inbound", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        boxCount: parseInt(form.boxCount, 10) || 1,
        eta: form.eta || null,
        items,
      }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "创建失败");
      return;
    }
    router.push(`/inbound/${data.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="card-panel grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">头程物流</label>
          <select
            className="input"
            value={form.shippingMethod}
            onChange={(e) => setForm({ ...form, shippingMethod: e.target.value })}
          >
            <option value="sea">海运</option>
            <option value="air">空运</option>
            <option value="express">快递</option>
          </select>
        </div>
        <div>
          <label className="label">跟踪号</label>
          <input
            className="input"
            value={form.trackingNo}
            onChange={(e) => setForm({ ...form, trackingNo: e.target.value })}
          />
        </div>
        <div>
          <label className="label">箱数</label>
          <input
            className="input"
            type="number"
            min={1}
            value={form.boxCount}
            onChange={(e) => setForm({ ...form, boxCount: e.target.value })}
          />
        </div>
        <div>
          <label className="label">预计到仓</label>
          <input
            className="input"
            type="date"
            value={form.eta}
            onChange={(e) => setForm({ ...form, eta: e.target.value })}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label">备注</label>
          <input
            className="input"
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
          />
        </div>
      </div>

      <div className="card-panel">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-medium">箱内明细</h2>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setLines([...lines, { skuId: "", expectedQty: "1" }])}
          >
            加一行
          </button>
        </div>
        <div className="space-y-3">
          {lines.map((line, idx) => (
            <div key={idx} className="grid gap-3 sm:grid-cols-3">
              <select
                className="input sm:col-span-2"
                value={line.skuId}
                onChange={(e) => {
                  const next = [...lines];
                  next[idx] = { ...line, skuId: e.target.value };
                  setLines(next);
                }}
                required
              >
                <option value="">选择 SKU</option>
                {skus.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.skuCode} · {s.nameCn}
                  </option>
                ))}
              </select>
              <input
                className="input"
                type="number"
                min={1}
                value={line.expectedQty}
                onChange={(e) => {
                  const next = [...lines];
                  next[idx] = { ...line, expectedQty: e.target.value };
                  setLines(next);
                }}
              />
            </div>
          ))}
        </div>
      </div>

      {error ? (
        <p className="text-sm" style={{ color: "var(--danger)" }}>
          {error}
        </p>
      ) : null}
      <button className="btn-primary" disabled={loading}>
        {loading ? "提交中..." : "创建入库预报"}
      </button>
    </form>
  );
}
