# Playwright Web E2E 模板

[English documentation](README.md)

## 项目简介

这是一个基于 Playwright 和 TypeScript 的可复用 Web 端到端测试模板。框架通过类型化 Fixture 封装浏览器自动化、认证、API、数据库、数据清理和失败诊断，让项目测试专注于业务行为。

仓库包含两个示例：

- `examples/minimal`：本地、无外部依赖的 smoke 示例，也是默认 CI 目标。
- `projects/saucedemo`：包含认证和结算流程的完整公开站点参考项目。

## 快速开始

环境要求：Node.js 22.13 或更高版本、pnpm 11.5.2 和 Chromium。

```bash
pnpm install
pnpm exec playwright install chromium
cp .env.example .env.test
pnpm run check
pnpm run test:example
```

`test:example` 会启动仓库内置的本地服务，不需要账号、数据库或外网访问。

## 项目结构

```text
framework/            可复用框架代码和 Fixture
pages/                默认项目的 Page Object
flows/                跨页面业务流程
tests/                默认项目测试用例
projects/saucedemo/   带认证的完整参考项目
examples/minimal/     稳定的本地 smoke 应用
tools/                环境检查和代码生成工具
auth/                 自动生成的浏览器登录状态
```

Page Object 只存放定位器和单页操作，Flow 负责编排跨页面流程，Spec 表达业务场景和断言。

## 环境配置

将 `.env.example` 复制为 `.env.test`。通过 `TEST_ENV` 选择 `.env.dev`、`.env.test` 或 `.env.staging`，进程和 CI 环境变量优先于文件配置。

最小配置：

```env
TEST_ENV=test
APP_ENV=test
BASE_URL=https://test.example.com
AUTH_ENABLED=false
API_ENABLED=false
DB_ENABLED=false
```

运行真实项目之前检查环境：

```bash
TEST_ENV=test pnpm run doctor
```

## 编写测试

生成不会覆盖现有文件的基础代码：

```bash
pnpm run generate:page -- Login
pnpm run generate:flow -- Checkout
pnpm run generate:spec -- checkout
```

Spec 必须从 `framework/fixtures/test` 或项目专属 Fixture 导入 `test` 和 `expect`：

```ts
import { test, expect } from '../framework/fixtures/test';

test('shows the dashboard', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
});
```

优先使用 `getByRole`、`getByLabel`、`getByTestId` 和稳定属性。不要使用固定等待，也不要在 Spec 中直接写定位器或 SQL。

## 可选能力

按项目需要启用：

- 认证：设置 `AUTH_ENABLED=true`，并通过项目适配器声明角色。
- API：设置 `API_ENABLED=true`，按需提供 `API_BASE_URL`。
- MySQL：设置 `DB_ENABLED=true`，并提供 `DB_HOST`、`DB_PORT`、`DB_USER`、`DB_PASSWORD` 和 `DB_NAME`。
- 数据清理：通过 `cleanup` Fixture 登记新建数据，清理动作会逆序执行。
- 失败诊断：失败用例保留截图、视频、Trace、Console 错误、页面错误和失败请求，并对凭据脱敏。

数据库账号应遵循最小权限原则。生产 SQL 检查只是纵深防御，不能替代只读数据库账号。

## SauceDemo 参考项目

SauceDemo 依赖外部网站，因此不加入默认 CI。将以下配置写入 `.env.test`：

```env
BASE_URL=https://www.saucedemo.com
SAUCEDEMO_BASE_URL=https://www.saucedemo.com
SAUCEDEMO_USERNAME=standard_user
SAUCEDEMO_PASSWORD=<your-demo-password>
SAUCEDEMO_PRODUCT_NAME=Sauce Labs Backpack
```

运行带认证的结算流程：

```bash
pnpm run auth:saucedemo
pnpm run test:saucedemo
pnpm run test:saucedemo:headed
```

该参考项目展示了配置、角色认证适配器、登录状态缓存、类型化 Fixture、Page Object、结算 Flow 和业务级 Spec。

## 常用命令

```bash
pnpm run check                    # 类型检查和单元测试
pnpm run typecheck                # 仅 TypeScript 检查
pnpm run test:unit                # Vitest 测试
pnpm run doctor                   # 配置、浏览器和 URL 检查
pnpm run test:example             # 稳定的本地 Playwright smoke 测试
pnpm test                         # 默认项目 Playwright 测试
pnpm run test:smoke               # 运行 @smoke 用例
pnpm run test:regression          # 运行 @regression 用例
pnpm run test:headed              # 有头浏览器模式
pnpm run test:debug               # Playwright Inspector
pnpm run report                   # 打开 HTML 报告
```
