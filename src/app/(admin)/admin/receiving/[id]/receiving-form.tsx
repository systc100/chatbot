"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Item = {
  id: string;
  skuCode: string;
  nameCn: string;
  expectedQty: number;
  receivedQty: number;
  damagedQty: number;
};

export function ReceivingForm({
  orderId,
  status,
  items: initial,
}: {
  orderId: string;
  status: string;
  items: Item[];
}) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const locked = status === "done" || status === "discrepancy";

  async function save(putaway: boolean) {
    setLoading(true);
    setMsg("");
    const res = await fetch(`/api/admin/receiving/${orderId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        putaway,
        items: items.map((i) => ({
          id: i.id,
          receivedQty: Number(i.receivedQty),
          damagedQty: Number(i.damagedQty),
        })),
      }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setMsg(data.error || "保存失败");
      return;
    }
    setMsg(putaway ? "已确认上架，库存已更新" : "实收已保存");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>SKU</th>
              <th>品名</th>
              <th>预报</th>
              <th>实收</th>
              <th>破损</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, idx) => (
              <tr key={item.id}>
                <td>{item.skuCode}</td>
                <td>{item.nameCn}</td>
                <td>{item.expectedQty}</td>
                <td>
                  <input
                    className="input w-24"
                    type="number"
                    min={0}
                    disabled={locked}
                    value={item.receivedQty}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = {
                        ...item,
                        receivedQty: Number(e.target.value),
                      };
                      setItems(next);
                    }}
                  />
                </td>
                <td>
                  <input
                    className="input w-24"
                    type="number"
                    min={0}
                    disabled={locked}
                    value={item.damagedQty}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = {
                        ...item,
                        damagedQty: Number(e.target.value),
                      };
                      setItems(next);
                    }}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!locked ? (
        <div className="flex flex-wrap gap-2">
          <button
            className="btn-secondary"
            disabled={loading}
            onClick={() => save(false)}
          >
            保存实收
          </button>
          <button
            className="btn-primary"
            disabled={loading}
            onClick={() => save(true)}
          >
            确认上架（写入库存）
          </button>
        </div>
      ) : (
        <p className="text-sm" style={{ color: "var(--muted)" }}>
          该入库单已完成，不可再改。
        </p>
      )}
      {msg ? (
        <p className="text-sm" style={{ color: "var(--brand)" }}>
          {msg}
        </p>
      ) : null}
    </div>
  );
}
