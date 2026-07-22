import Link from "next/link";
import { OutboundForm } from "../outbound-form";

export default function NewOutboundPage() {
  return (
    <div>
      <div className="mb-6">
        <Link href="/outbound" className="text-sm underline" style={{ color: "var(--brand)" }}>
          ← 返回列表
        </Link>
        <h1 className="page-title mt-2">新建出库订单</h1>
        <p className="page-desc">提交后将冻结库存并预估按件费用</p>
      </div>
      <OutboundForm />
    </div>
  );
}
