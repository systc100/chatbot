import { prisma } from "./prisma";
import { getCustomerUnitPriceCents } from "./settings";

/** Confirm inbound receiving: increase available inventory + write logs */
export async function confirmInboundPutaway(inboundOrderId: string) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.inboundOrder.findUnique({
      where: { id: inboundOrderId },
      include: { items: true },
    });
    if (!order) throw new Error("入库单不存在");
    if (order.status === "done" || order.status === "discrepancy") {
      throw new Error("入库单已完成");
    }

    let hasDiscrepancy = false;

    for (const item of order.items) {
      if (item.receivedQty !== item.expectedQty || item.damagedQty > 0) {
        hasDiscrepancy = true;
      }
      const goodQty = Math.max(0, item.receivedQty - item.damagedQty);
      const damaged = Math.max(0, item.damagedQty);

      let inv = await tx.inventory.findUnique({ where: { skuId: item.skuId } });
      if (!inv) {
        inv = await tx.inventory.create({
          data: {
            customerId: order.customerId,
            skuId: item.skuId,
            availableQty: 0,
            lockedQty: 0,
            defectiveQty: 0,
            stockedAt: null,
          },
        });
      }

      if (goodQty > 0) {
        const before = inv.availableQty;
        const after = before + goodQty;
        await tx.inventory.update({
          where: { id: inv.id },
          data: {
            availableQty: after,
            // 首次上架记录库龄起点
            stockedAt: inv.stockedAt ?? new Date(),
          },
        });
        await tx.inventoryLog.create({
          data: {
            customerId: order.customerId,
            skuId: item.skuId,
            changeType: order.type === "return" ? "return" : "inbound",
            refNo: order.orderNo,
            deltaQty: goodQty,
            beforeQty: before,
            afterQty: after,
            note: "收货上架",
          },
        });
        inv.availableQty = after;
      }

      if (damaged > 0) {
        const before = inv.defectiveQty;
        const after = before + damaged;
        await tx.inventory.update({
          where: { id: inv.id },
          data: { defectiveQty: after },
        });
        await tx.inventoryLog.create({
          data: {
            customerId: order.customerId,
            skuId: item.skuId,
            changeType: "inbound",
            refNo: order.orderNo,
            deltaQty: damaged,
            beforeQty: before,
            afterQty: after,
            note: "破损入残次",
          },
        });
      }
    }

    const status = hasDiscrepancy ? "discrepancy" : "done";
    return tx.inboundOrder.update({
      where: { id: order.id },
      data: { status },
    });
  });
}

/** Create outbound: lock inventory */
export async function createOutboundWithLock(params: {
  customerId: string;
  orderNo: string;
  recipientName: string;
  phone?: string;
  country?: string;
  state?: string;
  city?: string;
  zip?: string;
  address: string;
  labelFileUrl?: string;
  trackingNo?: string;
  note?: string;
  items: { skuId: string; qty: number }[];
}) {
  return prisma.$transaction(async (tx) => {
    const customer = await tx.customer.findUnique({
      where: { id: params.customerId },
    });
    if (!customer || customer.status !== "active") {
      throw new Error("客户未开通或已禁用");
    }

    const unitPrice = await getCustomerUnitPriceCents(customer.unitPriceCents);
    let totalPieces = 0;

    for (const item of params.items) {
      if (item.qty <= 0) throw new Error("数量必须大于 0");
      totalPieces += item.qty;
      const inv = await tx.inventory.findUnique({ where: { skuId: item.skuId } });
      if (!inv || inv.availableQty < item.qty) {
        const sku = await tx.sku.findUnique({ where: { id: item.skuId } });
        throw new Error(`SKU ${sku?.skuCode ?? item.skuId} 可用库存不足`);
      }
    }

    const estimatedFee = totalPieces * unitPrice;
    const availableCredit = customer.balanceCents + customer.creditLimitCents;
    if (availableCredit < estimatedFee) {
      throw new Error(
        `余额不足（预估费用 $${(estimatedFee / 100).toFixed(2)}，可用额度 $${(availableCredit / 100).toFixed(2)}），请先充值`
      );
    }

    for (const item of params.items) {
      const inv = await tx.inventory.findUniqueOrThrow({
        where: { skuId: item.skuId },
      });
      const before = inv.availableQty;
      await tx.inventory.update({
        where: { id: inv.id },
        data: {
          availableQty: inv.availableQty - item.qty,
          lockedQty: inv.lockedQty + item.qty,
        },
      });
      await tx.inventoryLog.create({
        data: {
          customerId: params.customerId,
          skuId: item.skuId,
          changeType: "lock",
          refNo: params.orderNo,
          deltaQty: -item.qty,
          beforeQty: before,
          afterQty: before - item.qty,
          note: "出库占用",
        },
      });
    }

    return tx.outboundOrder.create({
      data: {
        orderNo: params.orderNo,
        customerId: params.customerId,
        status: "pending",
        recipientName: params.recipientName,
        phone: params.phone,
        country: params.country,
        state: params.state,
        city: params.city,
        zip: params.zip,
        address: params.address,
        labelFileUrl: params.labelFileUrl,
        trackingNo: params.trackingNo,
        note: params.note,
        totalPieces,
        feeCents: estimatedFee,
        unitPriceCents: unitPrice,
        items: {
          create: params.items.map((i) => ({ skuId: i.skuId, qty: i.qty })),
        },
      },
      include: { items: true },
    });
  });
}

/** Cancel pending outbound: unlock inventory */
export async function cancelOutbound(orderId: string, customerId?: string) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.outboundOrder.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (!order) throw new Error("订单不存在");
    if (customerId && order.customerId !== customerId) throw new Error("FORBIDDEN");
    if (order.status !== "pending") throw new Error("仅待处理订单可取消");

    for (const item of order.items) {
      const inv = await tx.inventory.findUniqueOrThrow({
        where: { skuId: item.skuId },
      });
      const before = inv.availableQty;
      await tx.inventory.update({
        where: { id: inv.id },
        data: {
          availableQty: inv.availableQty + item.qty,
          lockedQty: Math.max(0, inv.lockedQty - item.qty),
        },
      });
      await tx.inventoryLog.create({
        data: {
          customerId: order.customerId,
          skuId: item.skuId,
          changeType: "unlock",
          refNo: order.orderNo,
          deltaQty: item.qty,
          beforeQty: before,
          afterQty: before + item.qty,
          note: "取消出库释放占用",
        },
      });
    }

    return tx.outboundOrder.update({
      where: { id: order.id },
      data: { status: "cancelled" },
    });
  });
}

/** Ship outbound: deduct locked inventory + charge balance */
export async function shipOutbound(params: {
  orderId: string;
  trackingNo?: string;
  operatorId?: string;
}) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.outboundOrder.findUnique({
      where: { id: params.orderId },
      include: { items: true, customer: true },
    });
    if (!order) throw new Error("订单不存在");
    if (order.status !== "pending" && order.status !== "processing") {
      throw new Error("订单状态不可发货");
    }

    const unitPrice = await getCustomerUnitPriceCents(
      order.customer.unitPriceCents
    );
    const feeCents = order.totalPieces * unitPrice;
    const customer = order.customer;
    const availableCredit = customer.balanceCents + customer.creditLimitCents;
    if (availableCredit < feeCents) {
      throw new Error("客户余额不足，无法发货");
    }

    for (const item of order.items) {
      const inv = await tx.inventory.findUniqueOrThrow({
        where: { skuId: item.skuId },
      });
      if (inv.lockedQty < item.qty) {
        throw new Error("占用库存异常，无法发货");
      }
      const beforeLocked = inv.lockedQty;
      await tx.inventory.update({
        where: { id: inv.id },
        data: { lockedQty: inv.lockedQty - item.qty },
      });
      await tx.inventoryLog.create({
        data: {
          customerId: order.customerId,
          skuId: item.skuId,
          changeType: "outbound",
          refNo: order.orderNo,
          deltaQty: -item.qty,
          beforeQty: beforeLocked,
          afterQty: beforeLocked - item.qty,
          note: "发货扣减占用库存",
        },
      });
    }

    const newBalance = customer.balanceCents - feeCents;
    await tx.customer.update({
      where: { id: customer.id },
      data: { balanceCents: newBalance },
    });
    await tx.transaction.create({
      data: {
        customerId: customer.id,
        type: "charge",
        amountCents: -feeCents,
        balanceAfterCents: newBalance,
        refOrderNo: order.orderNo,
        note: `出库计费 ${order.totalPieces} 件 × $${(unitPrice / 100).toFixed(2)}`,
        operatorId: params.operatorId,
      },
    });

    return tx.outboundOrder.update({
      where: { id: order.id },
      data: {
        status: "shipped",
        trackingNo: params.trackingNo || order.trackingNo,
        feeCents,
        unitPriceCents: unitPrice,
        shippedAt: new Date(),
      },
    });
  });
}

/** Manual inventory adjust */
export async function adjustInventory(params: {
  customerId: string;
  skuId: string;
  field: "availableQty" | "defectiveQty";
  delta: number;
  note: string;
  refNo?: string;
}) {
  if (!params.note?.trim()) throw new Error("必须填写调整原因");
  return prisma.$transaction(async (tx) => {
    let inv = await tx.inventory.findUnique({ where: { skuId: params.skuId } });
    if (!inv) {
      inv = await tx.inventory.create({
        data: {
          customerId: params.customerId,
          skuId: params.skuId,
          availableQty: 0,
          lockedQty: 0,
          defectiveQty: 0,
        },
      });
    }
    if (inv.customerId !== params.customerId) throw new Error("FORBIDDEN");

    const before = inv[params.field];
    const after = before + params.delta;
    if (after < 0) throw new Error("调整后数量不能为负");

    await tx.inventory.update({
      where: { id: inv.id },
      data: { [params.field]: after },
    });
    return tx.inventoryLog.create({
      data: {
        customerId: params.customerId,
        skuId: params.skuId,
        changeType: "adjust",
        refNo: params.refNo,
        deltaQty: params.delta,
        beforeQty: before,
        afterQty: after,
        note: params.note,
      },
    });
  });
}

/** Manual recharge */
export async function rechargeCustomer(params: {
  customerId: string;
  amountCents: number;
  note?: string;
  operatorId?: string;
}) {
  if (params.amountCents <= 0) throw new Error("充值金额必须大于 0");
  return prisma.$transaction(async (tx) => {
    const customer = await tx.customer.findUniqueOrThrow({
      where: { id: params.customerId },
    });
    const newBalance = customer.balanceCents + params.amountCents;
    await tx.customer.update({
      where: { id: customer.id },
      data: { balanceCents: newBalance },
    });
    return tx.transaction.create({
      data: {
        customerId: customer.id,
        type: "recharge",
        amountCents: params.amountCents,
        balanceAfterCents: newBalance,
        note: params.note || "手工充值",
        operatorId: params.operatorId,
      },
    });
  });
}
