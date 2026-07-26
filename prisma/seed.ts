import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  await prisma.inventoryLog.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.outboundItem.deleteMany();
  await prisma.outboundOrder.deleteMany();
  await prisma.inboundItem.deleteMany();
  await prisma.inboundOrder.deleteMany();
  await prisma.inventory.deleteMany();
  await prisma.sku.deleteMany();
  await prisma.announcement.deleteMany();
  await prisma.storageFeeTier.deleteMany();
  await prisma.user.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.storageFeeStrategy.deleteMany();
  await prisma.setting.deleteMany();

  await prisma.setting.createMany({
    data: [
      { key: "default_unit_price_cents", value: "80" },
      { key: "registration_enabled", value: "true" },
    ],
  });

  const adminHash = await bcrypt.hash("admin123", 10);
  const admin = await prisma.user.create({
    data: {
      email: "admin@wms.local",
      passwordHash: adminHash,
      role: "admin",
      status: "active",
    },
  });

  await prisma.announcement.create({
    data: {
      title: "系统上线通知",
      content: "欢迎使用海外仓管理系统。当前主收费为按件操作费；仓租为可选项，默认不开启。",
      displayType: "both",
      status: "published",
      createdById: admin.id,
    },
  });

  await prisma.storageFeeStrategy.create({
    data: {
      name: "一件代发默认仓租",
      type: "dropship",
      currency: "USD",
      billingUnit: "m3_day",
      volumeRounding: "none",
      rentFreeType: "first_n_days",
      rentFreeDays: 7,
      surchargeType: "none",
      minSkuVolumeM3: 0.001,
      billingMode: "unified",
      enabled: true,
      note: "备选策略：按库龄阶梯 × 体积/天；主流程仍按件收费",
      tiers: {
        create: [
          { minDays: 0, maxDays: 30, unitPriceCents: 50, sortOrder: 0 },
          { minDays: 31, maxDays: 60, unitPriceCents: 80, sortOrder: 1 },
          { minDays: 61, maxDays: null, unitPriceCents: 120, sortOrder: 2 },
        ],
      },
    },
  });

  const custHash = await bcrypt.hash("customer123", 10);

  const c1 = await prisma.customer.create({
    data: {
      code: "C0001",
      name: "测试卖家A",
      contact: "张三",
      phone: "13800000001",
      wechat: "seller_a",
      status: "active",
      unitPriceCents: 60,
      creditLimitCents: 0,
      balanceCents: 10000, // $100
    },
  });
  await prisma.user.create({
    data: {
      email: "seller-a@example.com",
      passwordHash: custHash,
      role: "customer",
      customerId: c1.id,
      status: "active",
    },
  });

  const c2 = await prisma.customer.create({
    data: {
      code: "C0002",
      name: "测试卖家B",
      contact: "李四",
      phone: "13800000002",
      wechat: "seller_b",
      status: "active",
      unitPriceCents: null,
      creditLimitCents: 500, // $5 overdraft
      balanceCents: 2000, // $20
    },
  });
  await prisma.user.create({
    data: {
      email: "seller-b@example.com",
      passwordHash: custHash,
      role: "customer",
      customerId: c2.id,
      status: "active",
    },
  });

  // pending customer for approval demo
  const c3 = await prisma.customer.create({
    data: {
      name: "待审核卖家",
      contact: "王五",
      phone: "13800000003",
      status: "pending",
      balanceCents: 0,
    },
  });
  await prisma.user.create({
    data: {
      email: "pending@example.com",
      passwordHash: custHash,
      role: "customer",
      customerId: c3.id,
      status: "active",
    },
  });

  const sku1 = await prisma.sku.create({
    data: {
      customerId: c1.id,
      skuCode: "A-TEE-001",
      nameCn: "基础T恤黑色",
      nameEn: "Basic Tee Black",
      weightG: 200,
      lengthCm: 30,
      widthCm: 25,
      heightCm: 2,
      barcode: "A-TEE-001",
    },
  });
  const sku2 = await prisma.sku.create({
    data: {
      customerId: c1.id,
      skuCode: "A-HAT-001",
      nameCn: "棒球帽",
      nameEn: "Baseball Cap",
      weightG: 120,
      lengthCm: 20,
      widthCm: 20,
      heightCm: 15,
      barcode: "A-HAT-001",
    },
  });
  await prisma.sku.create({
    data: {
      customerId: c2.id,
      skuCode: "B-BAG-001",
      nameCn: "帆布袋",
      nameEn: "Canvas Bag",
      weightG: 150,
      lengthCm: 40,
      widthCm: 30,
      heightCm: 5,
      barcode: "B-BAG-001",
    },
  });

  const stockedAt = new Date(Date.now() - 20 * 24 * 60 * 60 * 1000);
  await prisma.inventory.createMany({
    data: [
      {
        customerId: c1.id,
        skuId: sku1.id,
        availableQty: 100,
        lockedQty: 0,
        defectiveQty: 2,
        stockedAt,
      },
      {
        customerId: c1.id,
        skuId: sku2.id,
        availableQty: 50,
        lockedQty: 0,
        defectiveQty: 0,
        stockedAt,
      },
    ],
  });

  await prisma.inventoryLog.createMany({
    data: [
      {
        customerId: c1.id,
        skuId: sku1.id,
        changeType: "inbound",
        refNo: "SEED",
        deltaQty: 100,
        beforeQty: 0,
        afterQty: 100,
        note: "种子数据",
      },
      {
        customerId: c1.id,
        skuId: sku2.id,
        changeType: "inbound",
        refNo: "SEED",
        deltaQty: 50,
        beforeQty: 0,
        afterQty: 50,
        note: "种子数据",
      },
    ],
  });

  await prisma.transaction.create({
    data: {
      customerId: c1.id,
      type: "recharge",
      amountCents: 10000,
      balanceAfterCents: 10000,
      note: "初始充值",
    },
  });
  await prisma.transaction.create({
    data: {
      customerId: c2.id,
      type: "recharge",
      amountCents: 2000,
      balanceAfterCents: 2000,
      note: "初始充值",
    },
  });

  console.log("Seed OK");
  console.log("Admin: admin@wms.local / admin123");
  console.log("Customer A: seller-a@example.com / customer123");
  console.log("Customer B: seller-b@example.com / customer123");
  console.log("Pending: pending@example.com / customer123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
