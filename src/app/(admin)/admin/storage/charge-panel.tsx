"use client";

import { useState } from "react";
import { formatMoney } from "@/lib/money";

type Line = {
  customerCode: string | null;
  customerName: string;
  skuCode: string;
  qty: number;
  ageDays: number;
  volumeM3: number;
  feeCents: number;
  note: string;
};

export function StorageChargePanel() {
  const [lines, setLines] = useState<Line[]>([]);
  const [total, setTotal] = useState(0);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  async function preview() {
    setLoading(true);
    setMsg("");
    const res = await fetch("/api/admin/storage/charge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "preview" }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setMsg(data.error || "试算失败");
      return;
    }
    setLines(data.lines || []);
    setTotal(data.totalCents || 0);
    setMsg(`试算完成：${data.lines?.length || 0} 行，合计 ${formatMoney(data.totalCents || 0)}`);
  }

  async function charge() {
    if (!confirm("确认按试算结果计提今日仓租并扣客户余额？")) return;
    setLoading(true);
    setMsg("");
    const res = await fetch("/api/admin/storage/charge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "charge" }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setMsg(data.error || "计提失败");
      return;
    }
    const charged = (data.results || []).filter(
      (r: { feeCents: number; skipped?: string }) => r.feeCents > 0
    ).length;
    const skipped = (data.results || []).filter(
      (r: { skipped?: string }) => r.skipped
    ).length;
    setMsg(`已计提 ${charged} 个客户；跳过 ${skipped} 个（可能今日已计提）`);
  }

  return (
    <div className="card-panel space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-medium">仓租试算 / 计提</h2>
          <p className="text-xs" style={{ color: "var(--muted)" }}>
            仅对「已开启仓租」且绑定策略的客户，按当前库存库龄与体积计提 1 天费用
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary" disabled={loading} onClick={preview}>
            试算今日仓租
          </button>
          <button className="btn-primary" disabled={loading} onClick={charge}>
            确认计提扣费
          </button>
        </div>
      </div>
      {msg ? (
        <p className="text-sm" style={{ color: "var(--brand)" }}>
          {msg}
        </p>
      ) : null}
      {lines.length > 0 ? (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>客户</th>
                <th>SKU</th>
                <th>数量</th>
                <th>库龄(天)</th>
                <th>体积(m³)</th>
                <th>费用</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l, i) => (
                <tr key={i}>
                  <td>
                    {l.customerCode} · {l.customerName}
                  </td>
                  <td>{l.skuCode}</td>
                  <td>{l.qty}</td>
                  <td>{l.ageDays}</td>
                  <td>{l.volumeM3.toFixed(4)}</td>
                  <td>{formatMoney(l.feeCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-3 py-2 text-sm font-medium">
            合计 {formatMoney(total)}
          </div>
        </div>
      ) : null}
    </div>
  );
}
