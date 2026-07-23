"use client";

export function MonthExportButton() {
  return (
    <a className="btn-secondary" href="/api/admin/finance/export?type=month">
      导出本月账单 CSV
    </a>
  );
}
