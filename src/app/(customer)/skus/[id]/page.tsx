import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/session";
import { SkuForm } from "../sku-form";

export default async function EditSkuPage({
  params,
}: {
  params: { id: string };
}) {
  const session = await requireCustomer();
  const sku = await prisma.sku.findFirst({
    where: { id: params.id, customerId: session.user.customerId! },
  });
  if (!sku) notFound();

  return (
    <div>
      <div className="mb-6">
        <Link href="/skus" className="text-sm underline" style={{ color: "var(--brand)" }}>
          ← 返回列表
        </Link>
        <h1 className="page-title mt-2">编辑 SKU · {sku.skuCode}</h1>
      </div>
      <SkuForm
        skuId={sku.id}
        initial={{
          skuCode: sku.skuCode,
          nameCn: sku.nameCn,
          nameEn: sku.nameEn || "",
          weightG: sku.weightG?.toString() || "",
          lengthCm: sku.lengthCm?.toString() || "",
          widthCm: sku.widthCm?.toString() || "",
          heightCm: sku.heightCm?.toString() || "",
          declareName: sku.declareName || "",
          declareValueCents: sku.declareValueCents
            ? (sku.declareValueCents / 100).toString()
            : "",
          barcode: sku.barcode || "",
        }}
      />
    </div>
  );
}
