import { getServerSession } from "next-auth";
import { jsonError } from "@/lib/api";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin") return jsonError("无权限", 403);

  const url = new URL(req.url);
  const type = url.searchParams.get("type") || "month";

  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  if (type === "month") {
    const charges = await prisma.transaction.findMany({
      where: {
        type: "charge",
        createdAt: { gte: start, lt: end },
      },
      include: { customer: true },
    });

    const map = new Map<
      string,
      { code: string; name: string; pieces: number; amount: number }
    >();
    for (const t of charges) {
      const key = t.customerId;
      const cur = map.get(key) || {
        code: t.customer.code || "",
        name: t.customer.name,
        pieces: 0,
        amount: 0,
      };
      // amount is negative for charge; fee pieces inferred from note if possible
      const m = t.note?.match(/(\d+)\s*件/);
      cur.pieces += m ? parseInt(m[1], 10) : 0;
      cur.amount += Math.abs(t.amountCents);
      map.set(key, cur);
    }

    const lines = [
      "customerCode,customerName,pieces,feeUSD",
      ...Array.from(map.values()).map(
        (r) =>
          `${r.code},${JSON.stringify(r.name)},${r.pieces},${(r.amount / 100).toFixed(2)}`
      ),
    ];
    return new Response(lines.join("\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="monthly-billing.csv"`,
      },
    });
  }

  const txs = await prisma.transaction.findMany({
    orderBy: { createdAt: "desc" },
    include: { customer: true },
  });
  const lines = [
    "time,customerCode,customerName,type,amountUSD,balanceAfterUSD,refOrderNo,note",
    ...txs.map(
      (t) =>
        `${t.createdAt.toISOString()},${t.customer.code || ""},${JSON.stringify(t.customer.name)},${t.type},${(t.amountCents / 100).toFixed(2)},${(t.balanceAfterCents / 100).toFixed(2)},${t.refOrderNo || ""},${JSON.stringify(t.note || "")}`
    ),
  ];
  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="transactions.csv"`,
    },
  });
}
