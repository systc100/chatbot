"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function CancelOutboundButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function onCancel() {
    if (!confirm("确认取消该订单？将释放占用库存。")) return;
    setLoading(true);
    const res = await fetch(`/api/outbound/${orderId}/cancel`, { method: "POST" });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      alert(data.error || "取消失败");
      return;
    }
    router.refresh();
  }

  return (
    <button className="btn-danger" disabled={loading} onClick={onCancel}>
      {loading ? "取消中..." : "取消订单"}
    </button>
  );
}
