# 海外仓管理系统（WMS + OMS + 计费）

按件计费的轻量海外仓 SaaS MVP。货主可注册、维护 SKU、预报入库、下发出库订单；仓库管理员负责审核客户、收货上架、出库发货与手工充值。

## 技术栈

- Next.js 14（App Router）+ TypeScript
- Prisma + SQLite（本地开箱即用；生产可改为 PostgreSQL）
- NextAuth（邮箱密码 + 角色）
- Tailwind CSS
- SheetJS（SKU Excel 导入）

## 快速开始

```bash
npm install
npm run db:reset   # 建表 + seed
npm run dev
```

打开 http://localhost:3000

### 演示账号

| 角色 | 邮箱 | 密码 |
|---|---|---|
| 管理员 | admin@wms.local | admin123 |
| 货主 A | seller-a@example.com | customer123 |
| 货主 B | seller-b@example.com | customer123 |
| 待审核 | pending@example.com | customer123 |

## 业务闭环

1. 货主注册 → 管理员审核分配客户编码
2. 货主维护 SKU → 创建入库预报
3. 管理员收货上架 → 库存增加（可追溯流水）
4. 货主下出库单并上传面单 → 冻结库存
5. 管理员发货 → 扣占用库存 + 按件扣余额
6. 管理员线下收款后手工充值入账

## 额外能力

- **公告**：管理员发布后，客户端顶部横幅和/或弹窗展示
- **仓租策略（可选）**：库龄阶梯 × 体积(m³)/天；客户默认关闭，主流程仍是按件收费。管理员可在「仓租策略」试算/计提

## 安全要点

- 客户数据一律按服务端 `session.customerId` 过滤
- 库存扣减与扣费使用 Prisma `$transaction`
- 金额以整数分（cents）存储

详细需求见 `docs/PRD.md`。
