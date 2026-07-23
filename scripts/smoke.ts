import { prisma } from "../src/lib/prisma";
import {
  confirmInboundPutaway,
  createOutboundWithLock,
  shipOutbound,
  cancelOutbound,
  rechargeCustomer,
} from "../src/lib/wms";
import { nextInboundOrderNo, nextOutboundOrderNo } from "../src/lib/order-no";

async function main() {
  const c1 = await prisma.customer.findFirstOrThrow({ where: { code: "C0001" } });
  const code = c1.code as string;
  const sku = await prisma.sku.findFirstOrThrow({
    where: { customerId: c1.id, skuCode: "A-TEE-001" },
  });

  const inNo = await nextInboundOrderNo(code);
  const inbound = await prisma.inboundOrder.create({
    data: {
      orderNo: inNo,
      customerId: c1.id,
      status: "receiving",
      shippingMethod: "express",
      boxCount: 1,
      items: {
        create: [{ skuId: sku.id, expectedQty: 10, receivedQty: 10, damagedQty: 0 }],
      },
    },
  });
  await confirmInboundPutaway(inbound.id);
  const inv1 = await prisma.inventory.findUniqueOrThrow({ where: { skuId: sku.id } });
  console.log("after inbound available:", inv1.availableQty);

  const outNo = await nextOutboundOrderNo(code);
  const out = await createOutboundWithLock({
    customerId: c1.id,
    orderNo: outNo,
    recipientName: "John",
    address: "1 Main St",
    country: "US",
    items: [{ skuId: sku.id, qty: 2 }],
    trackingNo: "TRACK123",
  });
  const inv2 = await prisma.inventory.findUniqueOrThrow({ where: { skuId: sku.id } });
  console.log(
    "after lock available/locked:",
    inv2.availableQty,
    inv2.lockedQty,
    "fee",
    out.feeCents
  );

  const balBefore = (
    await prisma.customer.findUniqueOrThrow({ where: { id: c1.id } })
  ).balanceCents;
  await shipOutbound({ orderId: out.id, trackingNo: "TRACK123" });
  const balAfter = (
    await prisma.customer.findUniqueOrThrow({ where: { id: c1.id } })
  ).balanceCents;
  const inv3 = await prisma.inventory.findUniqueOrThrow({ where: { skuId: sku.id } });
  console.log(
    "after ship balance:",
    balBefore,
    "->",
    balAfter,
    "locked:",
    inv3.lockedQty
  );

  const outNo2 = await nextOutboundOrderNo(code);
  const out2 = await createOutboundWithLock({
    customerId: c1.id,
    orderNo: outNo2,
    recipientName: "Jane",
    address: "2 Main St",
    items: [{ skuId: sku.id, qty: 1 }],
  });
  await cancelOutbound(out2.id, c1.id);
  console.log("cancel ok", out2.orderNo);

  await rechargeCustomer({
    customerId: c1.id,
    amountCents: 500,
    note: "test recharge",
  });
  console.log("SMOKE OK");
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
