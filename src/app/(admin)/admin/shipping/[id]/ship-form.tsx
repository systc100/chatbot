"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ShipForm({
  orderId,
  trackingNo: initial,
}: {
  orderId: string;
  trackingNo: string;
}) {
  const router = useRouter();
  const [trackingNo, setTrackingNo] = useState(initial);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  async function markProcessing() {
    setLoading(true);
    const res = await fetch(`/api/admin/shipping/${orderId}/processing`, {
      method: "POST",
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setMsg(data.error || "失败");
      return;
    }
    router.refresh();
  }

  async function ship() {
    if (!confirm("确认发货？将扣减占用库存并按件扣费。")) return;
    setLoading(true);
    setMsg("");
    const res = await fetch(`/api/admin/shipping/${orderId}/ship`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trackingNo }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setMsg(data.error || "发货失败");
      return;
    }
    setMsg("已发货并完成扣费");
    router.refresh();
  }

  return (
    <div className="card-panel max-w-xl space-y-3">
      <div>
        <label className="label">跟踪号</label>
        <input
          className="input"
          value={trackingNo}
          onChange={(e) => setTrackingNo(e.target.value)}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <button className="btn-secondary" disabled={loading} onClick={markProcessing}>
          标记处理中
        </button>
        <button className="btn-primary" disabled={loading} onClick={ship}>
          确认发货并扣费
        </button>
      </div>
      {msg ? (
        <p className="text-sm" style={{ color: "var(--brand)" }}>
          {msg}
        </p>
      ) : null}
    </div>
  );
}
