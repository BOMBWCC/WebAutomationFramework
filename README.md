# 可复用 Web E2E 测试模板

基于 Playwright Test 和 TypeScript 的可复用 Web 自动化测试模板。框架核心只要求 `BASE_URL`；认证、API、MySQL、数据准备和项目生命周期均按需启用。

接入新项目后，日常工作集中在三个目录：

- `pages/`：元素定位和页面操作。
- `flows/`：跨页面业务流程。
- `tests/`：测试场景与业务断言。

`projects/newbee-mall/` 仅是完整参考实现，不属于框架核心。

建议先保留 `projects/newbee-mall/`：它提供多角色登录、项目专属 Fixture、Repository、数据准备和清理脚本的完整样例。接入真实项目稳定后，如果不再需要参考，可以删除该目录，并移除 `package.json` 中的 `*:newbee` 脚本。

## 快速开始

```bash
npm install
npx playwright install chromium
npm run check
npm run test:example
```

`test:example` 会启动 `examples/minimal/server.ts`，运行一条不依赖登录、API 或数据库的 smoke 用例。根 `npm test` 面向真实项目，会读取 `.env.<TEST_ENV>`，不会启动示例服务。

## 新项目配置

复制示例配置：

```bash
cp .env.example .env.test
```

最小配置：

```env
TEST_ENV=test
BASE_URL=https://test.example.com
AUTH_ENABLED=false
API_ENABLED=false
DB_ENABLED=false
```

通过 `TEST_ENV=dev|test|staging` 选择 `.env.<环境>`。CI 环境变量优先于文件配置。

```bash
TEST_ENV=staging npm run doctor
TEST_ENV=staging npm run test:smoke
```

`npm run doctor` 检查配置、Chromium 安装和目标 URL 可达性，并为失败项给出修复提示。

Playwright 基础配置在 `playwright.base.config.ts`。根 `playwright.config.ts` 不绑定任何示例服务；`examples/minimal/playwright.config.ts` 只服务模板自检；业务项目可直接复用基础配置并覆盖 `testDir`、`projects` 或报告配置。

## 接入新 Web 项目

最小接入路径：

1. 在 `.env.test` 配置 `BASE_URL`，按需打开 `AUTH_ENABLED`、`API_ENABLED`、`DB_ENABLED`。
2. 在 `pages/` 编写页面对象，只放定位器和单页操作。
3. 在 `flows/` 编排业务流程，不写断言和底层 SQL。
4. 在 `tests/` 编写用例，只表达场景、数据和断言。
5. 运行 `npm run doctor`，再运行 `npm run test:smoke`。

如果项目需要多角色登录、数据库 Repository 或项目级初始化，参考 `projects/newbee-mall/project.config.ts` 新建自己的项目适配层，并通过 `PROJECT_CONFIG=projects/<your-project>/project.config.ts` 指定。

不需要认证、API 或数据库的项目，不必创建项目适配层；保持默认 Fixture 即可。

## 推荐目录

```text
framework/                   通用框架内核，不放业务代码
pages/                       当前项目页面对象
flows/                       当前项目业务流程
tests/                       当前项目测试用例
projects/newbee-mall/        newbee-mall 参考项目
tools/                       doctor 与代码生成器
examples/minimal/            零外部依赖验证站点
```

## 编写 Page、Flow 和 Spec

生成规范骨架：

```bash
npm run generate:page -- Login
npm run generate:flow -- Checkout
npm run generate:spec -- checkout
```

生成器不会覆盖已有文件，也不会猜测业务定位器。

页面对象只负责定位器和页面操作：

```ts
export class LoginPage extends BasePage {
  readonly username = this.page.getByLabel('用户名');
  readonly password = this.page.getByLabel('密码');
  readonly submit = this.page.getByRole('button', { name: '登录' });
}
```

Flow 组合页面操作，Spec 只表达场景、数据和断言。所有 Spec 必须从 `framework/fixtures/test` 或项目专属 Fixture 导入 `test` 和 `expect`。

## 多角色认证

项目配置实现 `ProjectAdapter`，为每个角色注册认证适配器和账号：

```ts
export default {
  name: 'my-project',
  roles: {
    buyer: { adapter: buyerAuth, accounts: [buyerAccount] },
    admin: { adapter: adminAuth, accounts: [adminAccount] },
  },
};
```

用例只选择角色：

```ts
test.use({ role: 'buyer' });
```

登录态按环境、角色、账号隔离到 `auth/<环境>/<角色>/`。账号密码登录由项目适配器实现；以后接入 SSO、OAuth、验证码或短信时，继续实现同一个 `AuthAdapter` 接口即可。

## 可选 API 与数据库

启用 API：

```env
API_ENABLED=true
API_BASE_URL=https://test.example.com/api
```

Fixture 提供 `api` 客户端，统一合并 Header、检查非 2xx 响应并释放请求上下文。具体接口仍应封装在项目 API Client 中。

启用 MySQL：

```env
DB_ENABLED=true
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=change_me
DB_NAME=app_test
```

SQL 只写在项目 Repository 中。`APP_ENV=prod` 时，`query()` 和 `execute()` 都只允许明确的读语句：`SELECT`、`SHOW`、`EXPLAIN`、`DESCRIBE`、`DESC`。

## 测试数据清理

创建数据后立即登记清理动作：

```ts
test('creates an order', async ({ cleanup }) => {
  const order = await createOrder();
  cleanup.register(`order:${order.id}`, () => deleteOrder(order.id));
});
```

清理动作逆序执行。多个清理失败会被聚合并附加到报告，不会遮蔽原始用例失败。

## 定位器与等待规范

优先级：`getByRole`、`getByLabel`、`getByTestId`、稳定属性，最后才使用 CSS 结构和模糊文本。

- 禁止提交固定 `waitForTimeout`。
- 页面跳转使用 Playwright 导航和可见性断言。
- Spec 不写定位器、不写 SQL、不重复登录步骤。
- Page 不编排跨页面业务。
- Flow 不直接包含数据库实现细节。

## 失败诊断与报告

失败默认保留 screenshot、video 和 trace。Fixture 在用例失败且存在诊断条目时额外附加：

- 浏览器 Console error。
- 未处理 Page error。
- 失败网络请求。
- 当前 URL 和诊断附件。

密码、Authorization、Token、Cookie、Secret 和项目声明的敏感字段在附件中脱敏。

```bash
npm run report
```

产物位于 `playwright-report/` 和 `test-results/`，JUnit 输出为 `test-results/junit.xml`。

## 常用命令

```bash
npm run check                 # TypeScript + 框架单元测试
npm run doctor                # 环境就绪检查
npm run test:example          # 最小示例 E2E，会启动 examples/minimal
npm test                      # 当前项目 E2E，尊重 .env.<TEST_ENV>
npm run test:smoke            # 当前项目 smoke，尊重 .env.<TEST_ENV>
npm run test:example:smoke
npm run test:regression
npm run test:headed
npm run test:debug
npm run report
```

## newbee-mall 参考项目

newbee-mall 是参考项目，不参与通用框架默认命令和 CI。它展示：

- 多角色认证：商城用户与后台管理员。
- 项目专属 Fixture：组合业务 Repository。
- Flow：跨页面下单流程。
- MySQL Repository：数据准备、断言与清理。
- 独立 Playwright 配置：`projects/newbee-mall/playwright.config.ts`。

运行前，根 `.env.test` 需额外提供：

```env
BASE_URL=http://127.0.0.1:28089
MALL_BASE_URL=http://127.0.0.1:28089
ADMIN_BASE_URL=http://127.0.0.1:28089/admin
MALL_USERNAME=test_user
MALL_PASSWORD=change_me
ADMIN_USERNAME=admin
ADMIN_PASSWORD=change_me
DB_ENABLED=true
DB_HOST=127.0.0.1
DB_USER=root
DB_PASSWORD=change_me
DB_NAME=newbee_mall_db
```

```bash
npm run seed:newbee
npm run auth:newbee
npm run test:newbee:smoke
npm run clean:newbee
```

登录页存在验证码时使用 `npm run auth:newbee:chrome`，人工完成验证码后登录态仍由框架统一保存。
