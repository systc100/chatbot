import Link from "next/link";
import { EmptyState } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/session";
import { SkuImportButton } from "./sku-import";

export default async function SkusPage() {
  const session = await requireCustomer();
  const skus = await prisma.sku.findMany({
    where: { customerId: session.user.customerId! },
    orderBy: { createdAt: "desc" },
    include: { inventory: true },
  });

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">SKU 管理</h1>
          <p className="page-desc">维护产品档案，支持 Excel 批量导入</p>
        </div>
        <div className="flex gap-2">
          <SkuImportButton />
          <Link href="/skus/new" className="btn-primary">
            新建 SKU
          </Link>
        </div>
      </div>
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>SKU</th>
              <th>中文名</th>
              <th>英文名</th>
              <th>可用/占用/残次</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {skus.map((s) => (
              <tr key={s.id}>
                <td className="font-medium">{s.skuCode}</td>
                <td>{s.nameCn}</td>
                <td>{s.nameEn || "-"}</td>
                <td>
                  {s.inventory?.availableQty ?? 0} / {s.inventory?.lockedQty ?? 0} /{" "}
                  {s.inventory?.defectiveQty ?? 0}
                </td>
                <td>
                  <Link href={`/skus/${s.id}`} className="text-sm underline" style={{ color: "var(--brand)" }}>
                    编辑
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {skus.length === 0 ? <EmptyState text="暂无 SKU，先新建或导入" /> : null}
      </div>
    </div>
  );
}
