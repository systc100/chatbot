import { prisma } from "./prisma";

function pad(n: number, width = 4): string {
  return String(n).padStart(width, "0");
}

export async function nextCustomerCode(): Promise<string> {
  const last = await prisma.customer.findFirst({
    where: { code: { not: null } },
    orderBy: { code: "desc" },
  });
  let next = 1;
  if (last?.code) {
    const num = parseInt(last.code.replace(/\D/g, ""), 10);
    if (!Number.isNaN(num)) next = num + 1;
  }
  return `C${pad(next)}`;
}

function todayStamp(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}${m}${day}`;
}

export async function nextInboundOrderNo(customerCode: string): Promise<string> {
  const stamp = todayStamp();
  const prefix = `IN-${customerCode}-${stamp}-`;
  const last = await prisma.inboundOrder.findFirst({
    where: { orderNo: { startsWith: prefix } },
    orderBy: { orderNo: "desc" },
  });
  let seq = 1;
  if (last) {
    const part = last.orderNo.split("-").pop();
    const n = parseInt(part || "0", 10);
    if (!Number.isNaN(n)) seq = n + 1;
  }
  return `${prefix}${pad(seq, 3)}`;
}

export async function nextOutboundOrderNo(customerCode: string): Promise<string> {
  const stamp = todayStamp();
  const prefix = `OUT-${customerCode}-${stamp}-`;
  const last = await prisma.outboundOrder.findFirst({
    where: { orderNo: { startsWith: prefix } },
    orderBy: { orderNo: "desc" },
  });
  let seq = 1;
  if (last) {
    const part = last.orderNo.split("-").pop();
    const n = parseInt(part || "0", 10);
    if (!Number.isNaN(n)) seq = n + 1;
  }
  return `${prefix}${pad(seq, 3)}`;
}
