# Web 自动化测试框架后续开发方案

> Historical note: this document records the original newbee-mall-era design. For current setup and usage, see `README.md` and `README_CN.md`.

本文档用于整理通用 Web 自动化测试框架的后续建设方向。`newbee-mall` 只是当前阶段的样例项目和验证场，用于验证框架能力是否可落地；框架本身应保持可迁移、可扩展、可复用，不与单一业务系统深度绑定。

## 目标

- 支持本地、测试环境、CI 环境稳定执行 smoke 与 regression。
- 将造数、清理、登录态、页面操作、业务流程、数据库校验沉淀为可复用能力。
- 降低新增用例成本，避免每个 spec 重复写登录、造数、SQL、等待、断言。
- 提升失败定位效率，失败时能快速看到 trace、截图、视频、日志、console/network 信息。
- 保持框架轻量，先服务 Web E2E，不提前引入过重平台化能力。
- 支持以配置或适配层接入不同 Web 项目，业务差异沉淀在项目层，不污染框架核心层。

## 框架定位

框架建议拆成“通用核心层”和“项目适配层”：

```text
core/
  config/               通用环境配置、校验、运行模式
  fixtures/             通用 fixture 扩展
  utils/                retry、logger、date、random、assertion 等
  reporting/            报告、附件、失败诊断
  ai/                   AI 辅助分析、定位修复、用例生成入口

projects/
  newbee-mall/
    pages/              newbee-mall 页面对象
    flows/              newbee-mall 业务流
    data/               newbee-mall 测试数据定义
    repositories/       newbee-mall 数据库访问
    specs/              newbee-mall 用例
```

当前仓库还没有完成上述目录重构，但后续开发应按这个方向演进。这样 `newbee-mall` 只是第一个 project adapter，后续接入 CRM、商城、后台管理系统或其他 Web 项目时，只需要新增项目层代码。

### 通用层负责什么

- Playwright 基础配置。
- 环境变量读取与校验。
- 通用 fixture。
- 日志、重试、报告、失败诊断。
- 通用断言工具。
- 通用数据工厂协议。
- AI 分析与修复流程。

### 项目层负责什么

- 页面对象。
- 业务 Flow。
- 项目专属测试数据。
- 项目专属 DB/API client。
- 项目专属用例。
- 项目专属登录态生成逻辑。

### 不建议放进通用层的内容

- 具体业务表结构。
- 具体商品、订单、用户字段。
- 固定业务流程。
- 与某个系统 DOM 强绑定的定位器。
- 某个项目的账号、地址、支付、库存规则。

## 一、CI/CD 部署方案

### 推荐流水线步骤

CI 中建议按以下顺序执行：

```bash
npm ci
npx playwright install --with-deps chromium
npm run typecheck
npm run seed
npm run auth
npm run test:smoke
```

执行结束后归档以下目录：

- `playwright-report/`
- `test-results/`
- 后续如引入 Allure，再归档 `allure-results/` 与生成后的 `allure-report/`

### GitHub Actions 示例

```yaml
name: e2e-smoke

on:
  workflow_dispatch:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  smoke:
    runs-on: ubuntu-latest
    timeout-minutes: 30

    env:
      APP_ENV: test
      BASE_URL: ${{ secrets.BASE_URL }}
      MALL_BASE_URL: ${{ secrets.MALL_BASE_URL }}
      ADMIN_BASE_URL: ${{ secrets.ADMIN_BASE_URL }}
      DB_HOST: ${{ secrets.DB_HOST }}
      DB_PORT: ${{ secrets.DB_PORT }}
      DB_USER: ${{ secrets.DB_USER }}
      DB_PASSWORD: ${{ secrets.DB_PASSWORD }}
      DB_NAME: ${{ secrets.DB_NAME }}
      ADMIN_USERNAME: ${{ secrets.ADMIN_USERNAME }}
      ADMIN_PASSWORD: ${{ secrets.ADMIN_PASSWORD }}
      MALL_USERNAME: ${{ secrets.MALL_USERNAME }}
      MALL_PASSWORD: ${{ secrets.MALL_PASSWORD }}

    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm

      - run: npm ci
      - run: npx playwright install --with-deps chromium
      - run: npm run typecheck
      - run: npm run seed
      - run: npm run auth
      - run: npm run test:smoke

      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: playwright-report
          path: |
            playwright-report/
            test-results/
```

### Jenkins 示例

```groovy
pipeline {
  agent any

  stages {
    stage('Install') {
      steps {
        sh 'npm ci'
        sh 'npx playwright install --with-deps chromium'
      }
    }

    stage('Quality Gate') {
      steps {
        sh 'npm run typecheck'
      }
    }

    stage('Prepare Data And Auth') {
      steps {
        sh 'npm run seed'
        sh 'npm run auth'
      }
    }

    stage('Smoke') {
      steps {
        sh 'npm run test:smoke'
      }
    }
  }

  post {
    always {
      archiveArtifacts artifacts: 'playwright-report/**, test-results/**', allowEmptyArchive: true
    }
  }
}
```

### 部署注意事项

- CI 环境需要能访问被测 Web 服务与 MySQL。
- 密码、数据库连接、登录账号必须走 CI Secret，不提交到仓库。
- 如果登录页存在验证码，CI 中不应依赖手工输入，建议提供测试环境验证码绕过、固定验证码、后端登录接口或预置 storageState。
- `APP_ENV=prod` 时禁止执行清理、更新、删除类数据库操作。

## 二、测试数据复用方案

造数据建议做成方法，而且应该作为框架能力沉淀。当前 `scripts/seed-test-data.ts` 更像“数据就绪检查”，后续可以扩展为真正的数据工厂。

### 推荐分层

```text
test-data/
  users.ts              静态默认数据
  goods.ts              静态默认数据
  orders.ts             静态默认数据

factories/
  user.factory.ts       创建用户、地址等
  goods.factory.ts      创建商品、库存、分类等
  order.factory.ts      创建订单前置数据

fixtures/
  data.fixture.ts       注入 dataFactory / cleanup

clients/db/
  *.repository.ts       只封装 SQL，不写业务流程
```

### 使用方式示例

```ts
test('@smoke 用户可以下单', async ({ dataFactory, mallOrderFlow, orderRepo }) => {
  const user = await dataFactory.user.createMallUser();
  const goods = await dataFactory.goods.createAvailableGoods();

  await mallOrderFlow.loginAs(user);
  const result = await mallOrderFlow.placeOrder({ goodsName: goods.goodsName });

  await expectOrderCreated(orderRepo, result.orderNo);
});
```

### 设计建议

- 每次运行生成唯一 `runId`，例如 `AUTO_20260615_153000_xxxx`。
- 自动化数据统一带 `AUTO_` 前缀。
- 数据创建方法返回业务对象，不让 spec 关心数据库字段细节。
- 清理方法按 `runId` 清理，避免误删其他测试数据。
- Repository 只做 SQL；Factory 负责编排多个 repository。
- 数据无法创建时，错误信息要说明缺哪张表、哪类字段、哪个环境变量。

## 三、框架复用案例

后续新增业务线时，推荐按“Page Object -> Flow -> Spec -> DB/API 校验”的顺序复用。

### 前台商城复用

```ts
test('@regression 用户可以加入购物车', async ({ mallOrderFlow }) => {
  await mallOrderFlow.addGoodsToCart({
    goodsName: 'AUTO_测试商品',
    quantity: 2,
  });
});
```

### 后台管理复用

```ts
test('@admin 管理员可以创建商品', async ({ adminGoodsFlow, goodsRepo }) => {
  const goods = await adminGoodsFlow.createGoods({
    goodsName: 'AUTO_后台创建商品',
    stock: 100,
  });

  await expectGoodsCreated(goodsRepo, goods.goodsName);
});
```

### 跨端到端链路复用

```ts
test('@regression 后台创建商品后前台可以下单', async ({
  adminGoodsFlow,
  mallOrderFlow,
  orderRepo,
}) => {
  const goods = await adminGoodsFlow.createGoods({ goodsName: 'AUTO_E2E商品' });
  const order = await mallOrderFlow.placeOrder({ goodsName: goods.goodsName });

  await expectOrderCreated(orderRepo, order.orderNo);
});
```

## 四、质量门禁

建议增加以下脚本：

```json
{
  "scripts": {
    "typecheck": "tsc --noEmit",
    "lint": "eslint .",
    "format": "prettier --write .",
    "format:check": "prettier --check ."
  }
}
```

第一阶段至少加入 `typecheck`，因为 TypeScript 严格模式已经打开，收益很高。ESLint 和 Prettier 可以第二阶段补。

## 五、定位器规范

当前 Page Object 里有较多兼容式定位，例如文本、class、`li`、`button:has-text()`。这适合早期适配，但长期会增加误点概率。

### 推荐规范

- 优先使用 `data-testid`。
- 其次使用 role，例如 `getByRole('button', { name: '提交订单' })`。
- 再其次使用 label、placeholder。
- 最后才使用 CSS class、文本模糊匹配、DOM 结构定位。

### 前端建议

关键元素建议加稳定测试属性：

```html
<button data-testid="submit-order-button">提交订单</button>
<input data-testid="goods-search-input" />
<div data-testid="goods-card">...</div>
```

框架内可以统一封装：

```ts
getByTestId(testId: string) {
  return this.page.getByTestId(testId);
}
```

## 六、环境配置校验

当前 `config/env.ts` 已经检查必填环境变量。后续建议补充：

- URL 格式校验：`BASE_URL`、`MALL_BASE_URL`、`ADMIN_BASE_URL` 必须是合法 URL。
- 数字校验：`DB_PORT` 必须是合法端口。
- 环境保护：`APP_ENV=prod` 时禁止执行清理、造数、更新 SQL。
- `.env.example` 一致性检查：required 字段缺失时在 CI 中失败。
- 支持 `.env.local` 或 `.env.test.local` 覆盖本地私有配置。

## 七、多浏览器与多设备

当前只配置了 `chromium`。建议分阶段补：

第一阶段：

- `chromium`
- `Desktop Chrome`

第二阶段：

- `firefox`
- `webkit`

第三阶段：

- `Mobile Chrome`
- `Mobile Safari`

建议 smoke 先只跑 Chromium，regression 或夜间任务再跑完整矩阵，避免 CI 过慢。

## 八、报告与失败诊断

当前已有 HTML report、trace、screenshot、video。后续可以补：

- JUnit reporter：方便 CI 展示测试趋势。
- Allure：适合团队查看用例步骤、附件、历史趋势。
- 失败自动收集 console error。
- 失败自动收集 network failed request。
- 关键 flow 使用 `test.step` 包装，报告更好读。
- 对业务断言增加自定义错误信息。

Playwright reporter 示例：

```ts
reporter: [
  ['list'],
  ['html', { open: 'never' }],
  ['junit', { outputFile: 'test-results/junit.xml' }],
],
```

## 九、README 与团队规范

README 建议补充以下内容：

- 快速开始：本地最短执行路径。
- 环境变量说明。
- 目录职责说明。
- 新增 Page Object 规范。
- 新增 Flow 规范。
- 新增 Spec 规范。
- 测试标签规范。
- 测试数据规范。
- CI/CD 接入说明。
- 常见问题：验证码、登录态过期、数据库连接失败、定位器失效。

## 十、错误重试方案

### 是否需要 Tenacity

不建议在当前 TypeScript + Playwright 框架中直接引入 Tenacity。Tenacity 是 Python 生态里的重试库，更适合 Python 自动化或接口测试框架。

当前项目建议使用三层重试：

1. Playwright Test 级别重试：`retries`
2. 断言轮询：`expect.poll`
3. 框架内轻量 `retry` 工具方法

### 推荐做法

Playwright 配置里保留：

```ts
retries: process.env.CI ? 1 : 0
```

对异步业务状态使用 `expect.poll`：

```ts
await expect
  .poll(async () => orderRepo.findByOrderNo(orderNo), {
    timeout: 10_000,
    intervals: [500, 1000, 2000],
  })
  .not.toBeNull();
```

如果确实有非 Playwright 操作需要重试，可以封装一个小工具：

```ts
await retry(async () => {
  return await orderRepo.findByOrderNo(orderNo);
}, { retries: 3, intervalMs: 1000 });
```

注意：不要用重试掩盖真实 bug。只对网络波动、异步落库、消息队列延迟这类合理波动加重试。

## 十一、日志方案

### 是否需要 Loguru

不建议当前项目直接使用 Loguru。Loguru 是 Python 日志库，不适合 TypeScript 项目。

TypeScript 项目可以选择：

- 轻量方案：自定义 `logger.ts`，封装 `console.info/warn/error`。
- 标准 Node 方案：`pino`。
- 传统方案：`winston`。

第一阶段建议先做轻量日志封装，不急着引入重依赖。

### 推荐日志内容

- 当前环境：`APP_ENV`、`BASE_URL`、数据库 host/database，密码不打印。
- 造数结果：创建了哪些 `AUTO_` 数据。
- 清理结果：清理了多少订单、商品、用户。
- 登录态生成结果：生成哪个 storageState 文件。
- 失败辅助：当前 URL、关键业务 ID、订单号、商品名。

### 不建议记录

- 密码。
- Cookie。
- token。
- 完整 storageState 内容。
- 用户隐私数据。

## 十二、AI 驱动演进方案

AI 驱动可以作为这个框架的长期方向，但建议分阶段做。第一阶段目标不是“完全自动改测试”，而是“自动发现变化、生成修复建议、创建候选补丁、由人审核合入”。

### AI 驱动目标

- Web 页面结构变化时，辅助修复定位器。
- 需求文档变化时，辅助更新业务 Flow 和测试用例。
- 测试失败时，辅助判断是产品 bug、测试脚本过期、数据问题、环境问题，还是偶发问题。
- 自动生成候选 PR，但不直接无审查修改主干。

### 第一阶段：AI 辅助诊断

第一阶段建议先做 AI 辅助诊断，不直接做自动修复。核心目标是：测试失败后自动收集证据，AI 给出失败分类、前后端归因、可疑位置和处理建议，然后把结论沉淀到人工可读报告中。

建议采用两套报告：

```text
一次测试执行
  -> Playwright 原始产物：trace / screenshot / video / html report
  -> AI 诊断输入报告：给 AI 分析使用，结构化、证据充分、少废话
  -> 人工执行报告：给测试、开发、产品看，结论清楚、能定位用例和责任方向
```

#### 报告一：给 AI 看的诊断输入

AI 输入报告建议偏结构化，可以是 JSON，也可以是 Markdown + JSON 附件。推荐优先生成 JSON，便于后续接入不同模型或本地脚本。

建议文件：

```text
test-results/
  ai-diagnosis-input.json
  ai-diagnosis-input.md
```

建议包含：

- 项目信息：project name、baseURL、browser、viewport、环境名。
- 执行信息：spec 文件、用例标题、标签、开始时间、耗时、重试次数。
- 失败信息：错误堆栈、失败步骤、失败 locator、失败 URL。
- 页面证据：截图路径、trace 路径、video 路径。
- 浏览器证据：console error、page error、request failed、关键 response 状态码。
- DOM 证据：失败时 DOM snapshot 或 accessibility snapshot。
- 测试代码上下文：相关 spec、flow、page object 代码片段。
- 业务上下文：用户、商品、订单号、runId、测试数据来源。
- 数据库/API 证据：关键查询结果、接口响应摘要。

AI 输出建议也结构化，方便后续进入人工报告：

```json
{
  "failureType": "product_bug | test_script_outdated | test_data_issue | environment_issue | flaky | unknown",
  "ownerGuess": "frontend | backend | test_framework | test_data | environment | unknown",
  "confidence": 0.78,
  "summary": "提交订单按钮点击后接口返回 500，页面未出现订单号。",
  "evidence": [
    "POST /api/order returned 500",
    "console has no frontend exception",
    "database has no new order for user_id=1001"
  ],
  "suggestedActions": [
    "后端排查下单接口 500",
    "测试侧保留当前定位器，无需修复 locator"
  ]
}
```

#### 报告二：给人看的执行报告

人工报告不需要堆满所有原始信息，重点是让人快速判断“哪个用例失败、可能是谁的问题、下一步做什么”。

建议文件：

```text
playwright-report/
  index.html
test-results/
  human-summary.md
  human-summary.html
```

建议包含：

- 执行概览：总用例数、通过、失败、跳过、耗时、环境。
- 失败用例列表：用例标题、spec 文件、标签、重试次数。
- 每个失败用例的 AI 结论：
  - 失败类型。
  - 前端/后端/测试脚本/数据/环境归因。
  - 置信度。
  - 一句话摘要。
  - 建议处理人或处理方向。
- 证据入口：trace、截图、视频、console/network 摘要。
- 复现命令。
- 如果是疑似测试脚本过期，列出相关 Page Object 或 Flow 文件。

人工报告示例：

```md
## 失败用例：用户可以搜索商品并提交订单

- 结果：Failed
- 归因建议：backend
- 失败类型：product_bug
- 置信度：0.78
- AI 摘要：提交订单接口返回 500，页面没有生成订单号，数据库未产生订单记录。
- 建议动作：后端优先排查下单接口；测试脚本暂不调整。
- 复现命令：npx playwright test tests/smoke/mall-order-flow.spec.ts --grep "用户可以搜索商品并提交订单"
- 证据：trace.zip / screenshot.png / video.webm
```

#### 失败分类建议

第一阶段先保持分类简单：

- `product_bug`：产品缺陷。
- `test_script_outdated`：页面变更导致脚本过期，例如 locator 失效。
- `test_data_issue`：用户、商品、库存、地址等数据不满足前置条件。
- `environment_issue`：服务不可用、数据库连接失败、配置错误。
- `flaky`：偶发超时、网络波动、异步状态延迟。
- `unknown`：证据不足。

归因方向建议：

- `frontend`
- `backend`
- `test_framework`
- `test_data`
- `environment`
- `unknown`

#### 第一阶段实现边界

第一阶段只做：

- 收集失败证据。
- 生成 AI 输入报告。
- 调用 AI 生成诊断结论。
- 生成给人看的汇总报告。
- 在 CI 中归档两套报告。

第一阶段暂不做：

- 自动修改定位器。
- 自动修改 Flow 或 Spec。
- 自动提交 PR。
- 自动关闭或跳过失败用例。

### 页面变更自动更新定位器

推荐流程：

```text
测试失败
  -> 收集 trace、screenshot、DOM snapshot、console、network
  -> AI 分析失败原因
  -> 对比旧定位器与当前页面结构
  -> 生成候选定位器
  -> 本地自动回放验证
  -> 生成 patch / PR
  -> 人工审核后合入
```

需要沉淀的输入材料：

- Playwright trace。
- 失败截图。
- 当前页面 DOM snapshot。
- 当前 URL。
- 失败 locator。
- 相关 Page Object 源码。
- 如果有历史成功记录，也保留历史 DOM 或截图作为对比。

推荐优先修复顺序：

1. 如果页面存在 `data-testid`，优先切换到 `data-testid`。
2. 如果没有，优先选择稳定 role/name。
3. 再选择 label、placeholder。
4. 最后才使用 CSS class、文本模糊匹配、层级定位。

AI 生成的定位器必须自动验证：

```bash
npm run test:smoke -- --grep "@smoke"
```

或者只跑失败用例：

```bash
npx playwright test tests/smoke/mall-order-flow.spec.ts --grep "用户可以搜索商品并提交订单"
```

### 需求变化驱动 Flow 和用例更新

需求变化可以来自 PRD、接口文档、Notion 页面、Markdown 文件、OpenAPI 文档、Jira/禅道需求等。推荐先把需求输入规范化，再让 AI 生成测试资产。

推荐流程：

```text
需求文档变更
  -> AI 提取业务规则、角色、页面、主流程、异常流程
  -> 生成测试点清单
  -> 映射已有 Page Object / Flow / Spec
  -> 判断新增、修改、废弃哪些测试
  -> 生成候选 Flow 和 Spec
  -> 本地执行 smoke / targeted regression
  -> 输出变更说明与待人工确认点
```

生成内容建议分层：

- `test-plan.md`：AI 先生成测试点，不直接写代码。
- `flow`：只编排业务步骤，不写断言细节。
- `spec`：表达业务场景、断言、标签。
- `dataFactory`：生成对应测试数据。
- `repository/api client`：补充必要校验能力。

### AI 驱动能力的代码入口

后续可以设计这些命令：

```bash
npm run ai:analyze-failure -- --trace test-results/xxx/trace.zip
npm run ai:heal-locator -- --spec tests/smoke/mall-order-flow.spec.ts
npm run ai:generate-cases -- --requirement docs/requirements/order.md
npm run ai:update-flow -- --requirement docs/requirements/order.md
```

建议目录：

```text
core/ai/
  prompts/
    locator-healing.prompt.md
    requirement-to-cases.prompt.md
    failure-analysis.prompt.md
  analyzers/
    trace-analyzer.ts
    dom-snapshot-analyzer.ts
    requirement-analyzer.ts
  generators/
    locator-patch-generator.ts
    spec-generator.ts
    flow-generator.ts
```

### AI 自动修复的边界

AI 可以自动做：

- 给出失败原因分类。
- 生成候选定位器。
- 生成候选测试点。
- 生成候选 Page Object / Flow / Spec patch。
- 自动跑目标用例验证。
- 生成变更说明。

AI 不应该直接做：

- 无审查合入主干。
- 在生产环境执行造数或清理。
- 修改业务代码。
- 大范围重构测试框架。
- 删除已有用例。
- 根据不完整需求直接覆盖旧业务流。

### 需要提前建设的基础能力

AI 驱动不是凭空发生，需要先补这些“可观测输入”：

- 稳定的 trace、screenshot、video 产物。
- DOM snapshot 或 accessibility snapshot。
- 统一 Page Object 结构。
- 统一 locator 命名规范。
- `test.step` 标记业务步骤。
- 测试数据 runId。
- 失败时记录业务上下文，例如订单号、商品名、用户。
- 需求文档或测试点文档要有固定位置和格式。

### 推荐成熟度路线

第一阶段：AI 辅助诊断。

- 失败后汇总 trace、截图、console、network。
- AI 输出失败原因和可能修复点。
- 人手动修改。

第二阶段：AI 生成候选补丁。

- AI 修改 Page Object 里的定位器。
- 自动跑目标用例验证。
- 输出 patch，人工审核。

第三阶段：AI 生成测试点和用例草稿。

- 输入需求文档。
- 输出测试点清单。
- 生成 spec/flow 草稿。
- 人工补充业务细节。

第四阶段：AI 代理式维护。

- 监听需求文档、前端 DOM、接口文档变化。
- 自动创建测试更新 PR。
- CI 验证通过后等待人工 review。

## 十三、建议开发阶段

### 阶段 1：补齐工程底座

- 新增 `typecheck`。
- 新增 CI/CD 配置。
- 增加 JUnit reporter。
- 补充 README 规范。
- 增强 env 校验。

### 阶段 2：提升可复用能力

- 抽象 `dataFactory`。
- 完善 `seed` 与 `cleanup`。
- 增加 `runId`。
- 补充复用型断言工具。
- 拆分前台/后台 auth。

### 阶段 3：提升稳定性和诊断能力

- 推进 `data-testid` 定位规范。
- 增加 console/network 失败收集。
- 使用 `test.step` 优化报告。
- 引入轻量 logger。
- 对合理异步场景增加 `expect.poll` 或 `retry`。

### 阶段 4：通用化与项目适配

- 将 `newbee-mall` 移入 project adapter。
- 抽象 core fixture、core config、core reporting。
- 定义项目接入模板。
- 提供新项目初始化指南。

### 阶段 5：扩展覆盖面

- 后台商品管理。
- 购物车。
- 地址管理。
- 订单状态。
- 支付链路 mock。
- 多浏览器、多设备矩阵。

### 阶段 6：AI 驱动能力

- 失败诊断汇总。
- locator healing 候选补丁。
- 需求转测试点。
- 需求转 flow/spec 草稿。
- 自动创建待审核 PR。

## 待确认问题

后续真正开发前，需要确认这些点：

1. CI/CD 使用 GitHub Actions、Jenkins，还是公司内部流水线？
2. 测试环境验证码能否绕过，或者是否有后端登录接口可直接生成登录态？
3. 自动化是否允许直接写 MySQL 创建用户、商品、库存、地址？
4. 测试数据清理是否只按 `AUTO_` 前缀，还是需要按 `runId` 精准清理？
5. 是否能推动前端增加 `data-testid`？
6. 报告优先用 Playwright HTML + JUnit，还是需要 Allure？
7. 多浏览器是否是强需求，还是先保持 Chromium smoke，夜间任务再扩展？
8. 框架确定以通用 Web 自动化框架为目标，`newbee-mall` 仅作为样例项目；需要确认后续优先支持几个项目适配层。
9. AI 驱动使用哪种入口：本地 CLI、CI Bot、PR Bot，还是先由人工触发命令？
10. 需求来源是什么：Markdown、Notion、Jira/禅道、OpenAPI，还是多来源组合？
11. AI 生成的 patch 是否允许自动提交分支，还是只输出 diff 给人工处理？
12. 是否能保存历史 DOM snapshot / accessibility snapshot，用于页面变更对比？
13. AI 辅助诊断先按“两套报告”实现：AI 诊断输入报告和人工执行报告；后续需要确认报告格式优先使用 JSON + Markdown，还是直接生成 HTML。
14. AI 诊断是否只在失败后触发，还是每次执行后都生成完整分析。
15. AI 诊断结果是否需要推送到飞书、企业微信、钉钉或测试管理平台。
