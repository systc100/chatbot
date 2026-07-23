import { getServerSession } from "next-auth";
import * as XLSX from "xlsx";
import { jsonError, jsonOk } from "@/lib/api";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.customerId) return jsonError("未登录", 401);

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return jsonError("请上传文件");

  const buf = Buffer.from(await file.arrayBuffer());
  const wb = XLSX.read(buf, { type: "buffer" });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);

  let created = 0;
  let skipped = 0;
  for (const row of rows) {
    const skuCode = String(row.skuCode || row.SKU || row["SKU编码"] || "").trim();
    const nameCn = String(row.nameCn || row.name || row["产品名称"] || "").trim();
    if (!skuCode || !nameCn) {
      skipped++;
      continue;
    }
    try {
      await prisma.sku.create({
        data: {
          customerId: session.user.customerId,
          skuCode,
          nameCn,
          nameEn: row.nameEn ? String(row.nameEn) : null,
          weightG: row.weightG ? Number(row.weightG) : null,
          barcode: String(row.barcode || skuCode),
        },
      });
      created++;
    } catch {
      skipped++;
    }
  }

  return jsonOk({ created, skipped });
}
