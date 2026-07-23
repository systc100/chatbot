"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

type CustomerOpt = {
  id: string;
  label: string;
  skus: { id: string; label: string }[];
};

export function AdjustForm({ customers }: { customers: CustomerOpt[] }) {
  const router = useRouter();
  const [customerId, setCustomerId] = useState(customers[0]?.id || "");
  const skus = useMemo(
    () => customers.find((c) => c.id === customerId)?.skus || [],
    [customers, customerId]
  );
  const [skuId, setSkuId] = useState(skus[0]?.id || "");
  const [field, setField] = useState<"availableQty" | "defectiveQty">(
    "availableQty"
  );
  const [delta, setDelta] = useState("0");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");

  async function submit() {
    setMsg("");
    const res = await fetch("/api/admin/inventory/adjust", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId,
        skuId,
        field,
        delta: parseInt(delta, 10),
        note,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "调整失败");
      return;
    }
    setMsg("调整成功");
    setNote("");
    router.refresh();
  }

  return (
    <div className="card-panel grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      <div>
        <label className="label">客户</label>
        <select
          className="input"
          value={customerId}
          onChange={(e) => {
            setCustomerId(e.target.value);
            const first = customers.find((c) => c.id === e.target.value)?.skus[0];
            setSkuId(first?.id || "");
          }}
        >
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">SKU</label>
        <select
          className="input"
          value={skuId}
          onChange={(e) => setSkuId(e.target.value)}
        >
          {skus.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">字段</label>
        <select
          className="input"
          value={field}
          onChange={(e) =>
            setField(e.target.value as "availableQty" | "defectiveQty")
          }
        >
          <option value="availableQty">可用库存</option>
          <option value="defectiveQty">残次库存</option>
        </select>
      </div>
      <div>
        <label className="label">增减数量</label>
        <input
          className="input"
          type="number"
          value={delta}
          onChange={(e) => setDelta(e.target.value)}
        />
      </div>
      <div className="sm:col-span-2 lg:col-span-5">
        <label className="label">调整原因（必填）</label>
        <div className="flex flex-wrap gap-2">
          <input
            className="input flex-1"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="如：盘盈 / 盘亏 / 理赔"
          />
          <button className="btn-primary" onClick={submit}>
            提交调整
          </button>
        </div>
        {msg ? (
          <p className="mt-2 text-sm" style={{ color: "var(--brand)" }}>
            {msg}
          </p>
        ) : null}
      </div>
    </div>
  );
}
