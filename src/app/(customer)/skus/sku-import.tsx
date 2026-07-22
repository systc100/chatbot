"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

export function SkuImportButton() {
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function onFile(file: File) {
    setLoading(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/skus/import", { method: "POST", body: fd });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      alert(data.error || "导入失败");
      return;
    }
    alert(`成功导入 ${data.created} 条，跳过 ${data.skipped} 条`);
    router.refresh();
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        className="btn-secondary"
        disabled={loading}
        onClick={() => inputRef.current?.click()}
      >
        {loading ? "导入中..." : "Excel 导入"}
      </button>
    </>
  );
}
