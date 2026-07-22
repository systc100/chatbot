# 海外仓管理系统 · 产品需求与开发方案（PRD）

> 用途：本文档可直接作为 Cursor 的需求输入。按件计费、多客户注册使用的轻量海外仓系统（WMS + OMS + 计费）。

---

## 1. 项目定位

一个面向小型海外仓的 SaaS 式管理系统：

- 仓库方（管理员）：管理入库、库存、出库操作、计费与账单
- 客户（货主/跨境卖家）：注册账号后自助预报入库、管理 SKU、下发出库/代发订单、查库存、查账单
- 收费模式：**只按件收费**（每处理一件商品收固定费用），不做仓储费、体积费等复杂计费

目标：先做一个能跑通完整业务闭环的 MVP，功能宁少勿杂，后续再迭代。

---

## 2. 用户角色

| 角色 | 说明 | 权限 |
|---|---|---|
| 超级管理员（仓库方） | Rita / 仓库负责人 | 全部数据、客户审核、计费设置、账单管理 |
| 仓库操作员（可选，二期） | 收货、拣货、打包人员 | 仅操作类页面：收货上架、出库处理 |
| 客户（货主） | 注册使用系统的卖家 | 仅能看到和操作自己的数据（严格数据隔离） |

MVP 阶段可以只做两个角色：管理员 + 客户。

---

## 3. 核心业务流程

### 3.1 客户注册与开通
1. 客户在网站注册（邮箱 + 密码，邮箱验证可后置）
2. 填写基本资料：公司/店铺名、联系人、电话、微信号
3. 状态为「待审核」，管理员在后台审核通过后才能使用
4. 审核通过后系统自动为客户生成唯一客户编码（如 C0001），用于贴箱标识和单号前缀

### 3.2 SKU（产品）管理
客户自助维护自己的产品档案：
- SKU 编码（客户自定义，同一客户内唯一）
- 产品名称（中/英文）、图片
- 重量、尺寸（选填，用于以后扩展）
- 申报名称、申报价值（选填，用于国际转运场景）
- 条形码（可直接用 SKU 编码生成 Code128 条码打印）

### 3.3 入库流程（头程到仓）
1. **客户创建入库预报单**（ASN）：
   - 预计到仓时间、头程物流方式（海运/空运/快递）、头程跟踪号
   - 箱数、每箱明细（SKU + 数量），支持 Excel 批量导入
   - 系统生成入库单号（如 IN-C0001-20260721-001），客户打印箱唛贴箱
2. **仓库收货**：管理员在后台按预报单核对实收数量
   - 逐 SKU 录入实收数，与预报数不符时标记差异（多收/少收/破损）
3. **确认上架**：实收确认后，库存自动增加，入库单状态变为「已完成」
4. 客户端全程可见状态流转：待到仓 → 已到仓 → 收货中 → 已完成/有差异

### 3.4 库存管理
- 库存按「客户 + SKU」维度记录
- 三个数量字段：**可用库存**、**占用库存**（已下单待出库）、**残次库存**
- 客户下出库单时冻结（占用）库存，发货完成后扣减
- 所有库存变动写入流水表（何时、哪个单据、变动前后数量），可追溯
- 管理员可手工调整库存（盘盈盘亏），必须填原因，记入流水

### 3.5 出库流程（一件代发为主）
1. **客户创建出库订单**：
   - 收件人信息：姓名、电话、地址（国家/州/城市/邮编）
   - 商品明细：SKU + 数量（可多 SKU）
   - 物流方式：a) 客户自己上传面单 PDF（常见，客户在自己的物流账号买好单）b) 仓库代购面单（二期再做，MVP 先只支持上传面单）
   - 支持 Excel 批量导入订单 + 批量上传面单
2. **系统校验**：库存是否足够 → 不足则订单挂起提示；余额是否足够（见计费）
3. **仓库处理**：管理员看到待处理订单列表 → 拣货 → 打包 → 贴面单 → 标记「已发货」并回填跟踪号（上传面单的单子可自动从面单文件名或客户填写中带出跟踪号）
4. **计费触发**：订单标记发货的瞬间，按件数计费并从客户余额扣款
5. 订单状态：待处理 → 处理中 → 已发货 / 已取消 / 异常
6. **取消规则**：仅「待处理」状态可由客户自行取消，取消后释放占用库存

### 3.6 计费与财务（核心：只按件收费）
- **计费规则**：每个客户一个「单件操作费」单价（默认全局价，可对单个客户设置专属价）。例：默认 $0.80/件，大客户 $0.60/件
- **计费公式**：订单费用 = 订单内商品总件数 × 该客户单价（同一单多件按件累计）
- **扣费方式**：预充值余额制
  - 客户线下打款（Zelle/支付宝/微信/转账），管理员在后台手工给客户充值入账（MVP 不接支付网关，最省事也最稳）
  - 每次发货自动扣费，余额不足时订单不能发货，系统提示客户充值
  - 可给客户设置「允许透支额度」（可选，默认 0）
- **账单与流水**：
  - 客户端可查：余额、充值记录、每一笔扣费明细（关联订单号、件数、单价）
  - 管理员端可查：所有客户的余额与流水，可导出 Excel
  - 月账单导出（按客户、按月汇总件数与费用）

### 3.7 异常与售后（MVP 简化处理）
- 入库差异：收货时标记，客户端可见差异明细
- 退件入库：作为一种特殊入库类型（关联原出库单号），退回商品可选择重新入库（可用/残次）
- 丢件/破损理赔：MVP 先不做流程化，管理员手工调整库存 + 手工给余额补偿即可，流水里注明原因

### 3.8 通知（二期）
- 余额低于阈值邮件提醒
- 入库完成、订单发货邮件通知客户
- MVP 阶段可以先只在系统内用醒目状态提示代替

---

## 4. 页面清单

### 客户端（登录后）
1. 工作台：余额、可用库存概览、待处理/已发货订单数、异常提醒
2. SKU 管理：列表 / 新建 / 编辑 / Excel 导入
3. 入库预报：列表 / 新建预报 / 详情（状态与差异）
4. 库存查询：按 SKU 查三种库存 + 库存流水
5. 出库订单：列表 / 新建（含上传面单）/ Excel 批量导入 / 详情 / 取消
6. 财务中心：余额、充值记录、扣费流水、月账单下载
7. 账户设置：资料、改密码

### 管理员端
1. 工作台：今日待收货、待处理订单、余额不足客户提醒
2. 客户管理：审核、启/禁用、设置专属单价与透支额度、手工充值
3. 收货作业：按入库单录入实收、标差异、确认上架
4. 出库作业：待处理订单列表（可按客户筛选）、批量标记发货、回填跟踪号
5. 库存管理：全部客户库存、手工调整（带原因）
6. 财务管理：全部流水、充值入账、月账单导出
7. 系统设置：全局默认单价、注册开关

---

## 5. 技术方案（适合 Cursor 独立开发）

**推荐栈（一把梭，前后端一体，部署简单）：**

- 框架：**Next.js 14+（App Router）+ TypeScript**
- 数据库：**PostgreSQL**，用 **Prisma** 做 ORM（Cursor 对这套生态支持极好）
- 认证：**NextAuth (Auth.js)** 邮箱密码登录 + 角色字段区分 admin/customer
- UI：**Tailwind CSS + shadcn/ui**（后台管理界面开发效率最高）
- 文件存储（面单 PDF、产品图）：本地磁盘目录起步，或 S3/Cloudflare R2
- Excel 导入导出：SheetJS (xlsx)
- 部署：一台 VPS（如 $10-20/月）+ Docker Compose（Next.js + Postgres），或 Vercel + Neon/Supabase 托管数据库

**替代方案**：如果想更快，可用 Supabase（自带 Auth + Postgres + 存储 + RLS 行级数据隔离），前端仍是 Next.js。

**关键安全点（一定要在提示 Cursor 时强调）：**
- 所有客户数据查询必须带 `customerId` 过滤，服务端校验当前登录用户身份，绝不信任前端传来的 customerId
- 扣费与库存扣减必须放在**数据库事务**里，防止并发出库超卖/重复扣费
- 金额用整数分（cents）存储，不用浮点数

---

## 6. 数据模型（核心表）

```
User            id, email, passwordHash, role(admin/operator/customer), customerId?, status
Customer        id, code(C0001), name, contact, phone, wechat, status(pending/active/disabled),
                unitPriceCents(专属单价, 空则用全局), creditLimitCents, balanceCents
Sku             id, customerId, skuCode, nameCn, nameEn, imageUrl, weightG?, declareName?, declareValueCents?
InboundOrder    id, orderNo, customerId, status(pending/arrived/receiving/done/discrepancy),
                shippingMethod, trackingNo, boxCount, eta, createdAt
InboundItem     id, inboundOrderId, skuId, expectedQty, receivedQty, damagedQty
Inventory       id, customerId, skuId, availableQty, lockedQty, defectiveQty   (customerId+skuId 唯一)
InventoryLog    id, customerId, skuId, changeType(inbound/outbound/adjust/return),
                refNo, deltaQty, beforeQty, afterQty, note, createdAt
OutboundOrder   id, orderNo, customerId, status(pending/processing/shipped/cancelled/exception),
                recipientName, phone, country, state, city, zip, address,
                labelFileUrl, trackingNo, totalPieces, feeCents, shippedAt, createdAt
OutboundItem    id, outboundOrderId, skuId, qty
Transaction     id, customerId, type(recharge/charge/refund/adjust), amountCents,
                balanceAfterCents, refOrderNo?, note, operatorId, createdAt
Setting         key, value   (全局默认单价、注册开关等)
```

---

## 7. 开发排期（分阶段喂给 Cursor）

**第一期 MVP（先跑通闭环）**
1. 项目脚手架 + 数据库 schema + 登录注册 + 角色路由守卫
2. 管理员审核客户 + 客户资料
3. SKU 管理（含 Excel 导入）
4. 入库预报 → 收货 → 库存增加（含流水）
5. 出库订单（手工创建 + 上传面单）→ 库存冻结 → 发货扣库存
6. 按件计费 + 余额扣款 + 手工充值 + 流水查询
7. 双端工作台

**第二期**
- 出库订单 Excel 批量导入 + 面单批量匹配
- 月账单导出、库存/流水导出
- 邮件通知（余额不足、发货通知）
- 仓库操作员角色

**第三期（看业务量再说）**
- 对接物流 API 代购面单（如 EasyPost/Shippo）
- 店铺订单同步（Shopify/Amazon/TikTok Shop API）
- 库位管理、扫码枪收货/拣货（PDA 页面）

---

## 8. 给 Cursor 的使用建议

1. 新建项目后，把本文档放进项目根目录（如 `docs/PRD.md`），让 Cursor 每次都能引用
2. 按第 7 节的排期**一个模块一个模块提**，不要一次让它生成整个系统
3. 每个模块的提示词模板：
   > 参考 docs/PRD.md 第 X 节，实现「XXX」功能。要求：数据隔离（客户只能看自己的数据）、库存和扣费操作用 Prisma 事务、金额用整数分。先给我列出你要建/改的文件清单，我确认后再写代码。
4. 每完成一个模块，自己手动走一遍完整流程再进入下一个模块
5. 让 Cursor 写 seed 脚本造测试数据（1 个管理员 + 2 个测试客户 + 若干 SKU 和库存）
