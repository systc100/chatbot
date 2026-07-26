"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type StrategyOpt = { id: string; name: string };

export function CustomerAdminActions({
  customerId,
  status,
  unitPriceCents,
  creditLimitCents,
  defaultUnitPriceCents,
  storageBillingEnabled,
  storageStrategyId,
  strategies,
}: {
  customerId: string;
  status: string;
  unitPriceCents: number | null;
  creditLimitCents: number;
  defaultUnitPriceCents: number;
  storageBillingEnabled: boolean;
  storageStrategyId: string | null;
  strategies: StrategyOpt[];
}) {
  const router = useRouter();
  const [unitPrice, setUnitPrice] = useState(
    unitPriceCents != null ? (unitPriceCents / 100).toString() : ""
  );
  const [credit, setCredit] = useState((creditLimitCents / 100).toString());
  const [storageEnabled, setStorageEnabled] = useState(storageBillingEnabled);
  const [strategyId, setStrategyId] = useState(storageStrategyId || "");
  const [recharge, setRecharge] = useState("");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");

  async function call(path: string, body?: unknown) {
    setMsg("");
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "操作失败");
      return;
    }
    setMsg("操作成功");
    router.refresh();
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="card-panel space-y-3">
        <h2 className="font-medium">审核与状态</h2>
        {status === "pending" ? (
          <button
            className="btn-primary"
            onClick={() => call(`/api/admin/customers/${customerId}/approve`)}
          >
            审核通过并分配编码
          </button>
        ) : null}
        <p className="text-xs" style={{ color: "var(--muted)" }}>
          待审核客户请点「审核通过并分配编码」。仅点「启用」时也会自动补发客户编码。
        </p>
        <div className="flex gap-2">
          <button
            className="btn-secondary"
            onClick={() =>
              call(`/api/admin/customers/${customerId}/status`, {
                status: "active",
              })
            }
          >
            启用
          </button>
          <button
            className="btn-danger"
            onClick={() =>
              call(`/api/admin/customers/${customerId}/status`, {
                status: "disabled",
              })
            }
          >
            禁用
          </button>
        </div>
      </div>

      <div className="card-panel space-y-3">
        <h2 className="font-medium">计费设置（主：按件）</h2>
        <p className="text-xs" style={{ color: "var(--muted)" }}>
          全局默认单价 ${(defaultUnitPriceCents / 100).toFixed(2)}；留空表示使用默认
        </p>
        <div>
          <label className="label">专属按件单价 (USD)</label>
          <input
            className="input"
            type="number"
            step="0.01"
            value={unitPrice}
            onChange={(e) => setUnitPrice(e.target.value)}
            placeholder="留空=默认"
          />
        </div>
        <div>
          <label className="label">透支额度 (USD)</label>
          <input
            className="input"
            type="number"
            step="0.01"
            value={credit}
            onChange={(e) => setCredit(e.target.value)}
          />
        </div>
        <div className="rounded-md border p-3" style={{ borderColor: "var(--line)" }}>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={storageEnabled}
              onChange={(e) => setStorageEnabled(e.target.checked)}
            />
            开启仓租（可选，默认关闭）
          </label>
          <div className="mt-2">
            <label className="label">绑定仓租策略</label>
            <select
              className="input"
              value={strategyId}
              onChange={(e) => setStrategyId(e.target.value)}
              disabled={!storageEnabled}
            >
              <option value="">不绑定</option>
              {strategies.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <button
          className="btn-primary"
          onClick={() =>
            call(`/api/admin/customers/${customerId}/pricing`, {
              unitPriceCents:
                unitPrice === "" ? null : Math.round(parseFloat(unitPrice) * 100),
              creditLimitCents: Math.round(parseFloat(credit || "0") * 100),
              storageBillingEnabled: storageEnabled,
              storageStrategyId: storageEnabled && strategyId ? strategyId : null,
            })
          }
        >
          保存计费设置
        </button>
      </div>

      <div className="card-panel space-y-3 lg:col-span-2">
        <h2 className="font-medium">手工充值</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="label">金额 (USD)</label>
            <input
              className="input"
              type="number"
              step="0.01"
              value={recharge}
              onChange={(e) => setRecharge(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label">备注</label>
            <input
              className="input"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="如：Zelle 转账 / 微信收款"
            />
          </div>
        </div>
        <button
          className="btn-primary"
          onClick={() =>
            call(`/api/admin/customers/${customerId}/recharge`, {
              amountCents: Math.round(parseFloat(recharge || "0") * 100),
              note,
            })
          }
        >
          入账充值
        </button>
      </div>

      {msg ? (
        <p className="text-sm lg:col-span-2" style={{ color: "var(--brand)" }}>
          {msg}
        </p>
      ) : null}
    </div>
  );
}
