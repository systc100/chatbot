import Link from "next/link";
import { SkuForm } from "../sku-form";

export default function NewSkuPage() {
  return (
    <div>
      <div className="mb-6">
        <Link href="/skus" className="text-sm underline" style={{ color: "var(--brand)" }}>
          ← 返回列表
        </Link>
        <h1 className="page-title mt-2">新建 SKU</h1>
      </div>
      <SkuForm />
    </div>
  );
}
