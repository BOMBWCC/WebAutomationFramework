# Web E2E 自动化测试框架

基于 Playwright Test + TypeScript 的通用 Web E2E 自动化测试框架。当前阶段使用 `newbee-mall` 作为样例项目和验证场，重点验证前台下单流程、MySQL 数据库校验、登录态复用和 smoke 执行能力；后续框架能力应沉淀为可迁移到其他 Web 项目的通用能力。

## 项目特性

- Playwright + TypeScript
- POM 页面对象模式
- Flow 业务流程层
- Fixtures 注入 `page`、`flow`、`db repository`
- MySQL 数据库校验
- `.env.test` 环境配置
- `storageState` 登录态复用
- `@smoke` / `@regression` 标签
- 失败保留 trace / screenshot / video
- HTML Report
- 预留 CI/CD smoke 执行能力

## 安装依赖

```bash
npm install
npx playwright install chromium
```

## 配置 `.env.test`

根据实际环境修改根目录下的 `.env.test`：

```env
APP_ENV=test
BASE_URL=http://127.0.0.1:28089
MALL_BASE_URL=http://127.0.0.1:28089
ADMIN_BASE_URL=http://127.0.0.1:28089/admin
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=change_me
DB_NAME=newbee_mall_db
ADMIN_USERNAME=admin
ADMIN_PASSWORD=123456
MALL_USERNAME=test_user
MALL_PASSWORD=123456
```

## 生成登录态

```bash
npm run auth
```

命令会直接执行 `global.setup.ts`，分别登录前台用户和后台管理员，并生成：

- `auth/mall-user.storageState.json`
- `auth/admin.storageState.json`

如果你希望执行时直接拉起本机 Chrome，可使用：

```bash
npm run auth:chrome
```

## 执行 smoke

```bash
npm run seed
npm run auth
npm run test:smoke
```

如果你想本地联调时直接看到 Chrome 窗口：

```bash
npm run test:chrome
npm run test:smoke:chrome
```

## 查看报告

```bash
npm run report
```

## 目录结构

```text
newbee-mall-e2e/
├── tests/
├── pages/
├── flows/
├── fixtures/
├── clients/db/
├── test-data/
├── config/
├── utils/
├── auth/
├── scripts/
├── playwright.config.ts
├── global.setup.ts
├── package.json
└── .env.test
```

## 数据库校验说明

- `DbClient` 基于 `mysql2/promise`
- Repository 统一封装 SQL，Spec 不直接写 SQL
- 当前已实现：
  - `UserRepository`
  - `GoodsRepository`
  - `OrderRepository`
- smoke 用例会校验：
  - 用户存在
  - 商品可售
  - 订单主表生成
  - 订单明细表生成

## 测试数据规范

- 自动化创建的数据统一使用 `AUTO_` 前缀
- 禁止在生产环境执行清理脚本
- 禁止删除非 `AUTO_` 前缀数据
- 禁止在 spec 文件中直接写 `DELETE SQL`

## CI/CD 说明

当前阶段已具备最小 smoke 执行能力，CI 中建议使用以下步骤：

```bash
npm ci
npx playwright install --with-deps chromium
npm run seed
npm run auth
npm run test:smoke
```

可将 `playwright-report` 和 `test-results` 作为流水线产物归档。

更完整的 CI/CD 部署、测试数据复用、定位器规范、报告、日志与重试方案见：

- [Web 自动化测试框架后续开发方案](docs/framework-development-plan.md)

## 当前已实现范围

- 基于 `newbee-mall` 样例项目的前台用户登录态复用
- 基于 `newbee-mall` 样例项目的前台搜索商品并下单 Flow
- MySQL 订单校验样例
- smoke 用例骨架
- 测试数据检查与 AUTO_ 清理脚本

## 注意事项

- 由于不同 `newbee-mall` 部署版本的前端 DOM 可能存在差异，登录页、商品页和下单页的定位器可能需要按实际页面微调。
- 第一阶段未实现 Allure、多浏览器矩阵、复杂造数、支付链路和后台商品创建流程。
