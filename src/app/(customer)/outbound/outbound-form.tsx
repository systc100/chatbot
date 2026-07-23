"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

type SkuOption = {
  id: string;
  skuCode: string;
  nameCn: string;
  inventory?: { availableQty: number } | null;
};
type Line = { skuId: string; qty: string };

export function OutboundForm() {
  const router = useRouter();
  const [skus, setSkus] = useState<SkuOption[]>([]);
  const [form, setForm] = useState({
    recipientName: "",
    phone: "",
    country: "US",
    state: "",
    city: "",
    zip: "",
    address: "",
    trackingNo: "",
    note: "",
  });
  const [labelFile, setLabelFile] = useState<File | null>(null);
  const [lines, setLines] = useState<Line[]>([{ skuId: "", qty: "1" }]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/skus")
      .then((r) => r.json())
      .then(async (list: SkuOption[]) => {
        const invRes = await fetch("/api/inventory");
        const inv = await invRes.json();
        const map = new Map(
          (inv as { skuId: string; availableQty: number }[]).map((i) => [
            i.skuId,
            i.availableQty,
          ])
        );
        setSkus(
          list.map((s) => ({
            ...s,
            inventory: { availableQty: map.get(s.id) || 0 },
          }))
        );
      });
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const items = lines
      .filter((l) => l.skuId && Number(l.qty) > 0)
      .map((l) => ({ skuId: l.skuId, qty: parseInt(l.qty, 10) }));
    if (items.length === 0) {
      setError("请添加商品明细");
      setLoading(false);
      return;
    }
    if (!labelFile) {
      setError("请上传面单 PDF");
      setLoading(false);
      return;
    }

    const fd = new FormData();
    fd.append("payload", JSON.stringify({ ...form, items }));
    fd.append("label", labelFile);

    const res = await fetch("/api/outbound", { method: "POST", body: fd });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "创建失败");
      return;
    }
    router.push(`/outbound/${data.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="card-panel grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">收件人</label>
          <input
            className="input"
            required
            value={form.recipientName}
            onChange={(e) => setForm({ ...form, recipientName: e.target.value })}
          />
        </div>
        <div>
          <label className="label">电话</label>
          <input
            className="input"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </div>
        <div>
          <label className="label">国家</label>
          <input
            className="input"
            value={form.country}
            onChange={(e) => setForm({ ...form, country: e.target.value })}
          />
        </div>
        <div>
          <label className="label">州/省</label>
          <input
            className="input"
            value={form.state}
            onChange={(e) => setForm({ ...form, state: e.target.value })}
          />
        </div>
        <div>
          <label className="label">城市</label>
          <input
            className="input"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
          />
        </div>
        <div>
          <label className="label">邮编</label>
          <input
            className="input"
            value={form.zip}
            onChange={(e) => setForm({ ...form, zip: e.target.value })}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label">详细地址</label>
          <input
            className="input"
            required
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
        </div>
        <div>
          <label className="label">跟踪号（可选）</label>
          <input
            className="input"
            value={form.trackingNo}
            onChange={(e) => setForm({ ...form, trackingNo: e.target.value })}
          />
        </div>
        <div>
          <label className="label">面单 PDF</label>
          <input
            className="input"
            type="file"
            accept="application/pdf"
            required
            onChange={(e) => setLabelFile(e.target.files?.[0] || null)}
          />
        </div>
      </div>

      <div className="card-panel">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-medium">商品明细</h2>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setLines([...lines, { skuId: "", qty: "1" }])}
          >
            加一行
          </button>
        </div>
        <div className="space-y-3">
          {lines.map((line, idx) => (
            <div key={idx} className="grid gap-3 sm:grid-cols-3">
              <select
                className="input sm:col-span-2"
                required
                value={line.skuId}
                onChange={(e) => {
                  const next = [...lines];
                  next[idx] = { ...line, skuId: e.target.value };
                  setLines(next);
                }}
              >
                <option value="">选择 SKU</option>
                {skus.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.skuCode} · {s.nameCn}（可用 {s.inventory?.availableQty ?? 0}）
                  </option>
                ))}
              </select>
              <input
                className="input"
                type="number"
                min={1}
                value={line.qty}
                onChange={(e) => {
                  const next = [...lines];
                  next[idx] = { ...line, qty: e.target.value };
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
        {loading ? "提交中..." : "提交出库订单"}
      </button>
    </form>
  );
}
