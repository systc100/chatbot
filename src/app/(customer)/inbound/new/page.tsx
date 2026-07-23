import Link from "next/link";
import { InboundForm } from "../inbound-form";

export default function NewInboundPage() {
  return (
    <div>
      <div className="mb-6">
        <Link href="/inbound" className="text-sm underline" style={{ color: "var(--brand)" }}>
          ← 返回列表
        </Link>
        <h1 className="page-title mt-2">新建入库预报</h1>
      </div>
      <InboundForm />
    </div>
  );
}
