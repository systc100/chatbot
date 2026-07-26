import Link from "next/link";
import { StorageStrategyForm } from "../strategy-form";

export default function NewStorageStrategyPage() {
  return (
    <div>
      <div className="mb-6">
        <Link href="/admin/storage" className="text-sm underline" style={{ color: "var(--brand)" }}>
          ← 返回列表
        </Link>
        <h1 className="page-title mt-2">创建仓租策略</h1>
        <p className="page-desc">配置库龄阶梯与体积单价；默认不影响按件主收费</p>
      </div>
      <StorageStrategyForm />
    </div>
  );
}
