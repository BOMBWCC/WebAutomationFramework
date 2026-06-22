# Reusable Web Test Template Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convert the current newbee-mall Playwright project into a cloneable Web E2E template whose core needs only `BASE_URL`, while authentication, API, MySQL, diagnostics, and project adapters remain independently selectable.

**Architecture:** Build a dependency-light `framework/` core with typed configuration, composable fixtures, adapter contracts, lifecycle cleanup, and diagnostics. Keep all application-specific code under `projects/newbee-mall/`, and expose one stable fixture entry point to tests. Add Vitest unit tests for core behavior and retain Playwright for browser integration tests.

**Tech Stack:** TypeScript 5, Playwright Test 1.54, Zod 3, Vitest 3, dotenv 16, mysql2 3, tsx 4.

---

## Target File Map

- `framework/config/schema.ts`: typed core and optional-capability schema.
- `framework/config/load-config.ts`: deterministic multi-environment loading.
- `framework/config/types.ts`: exported inferred configuration types.
- `framework/project/project.config.ts`: project adapter contract and active adapter loading.
- `framework/auth/types.ts`: authentication adapter and role contracts.
- `framework/auth/storage-state.ts`: environment/role/account state paths.
- `framework/auth/manager.ts`: state validation and refresh orchestration.
- `framework/api/api-client.ts`: optional Playwright request context wrapper.
- `framework/db/types.ts`: database lifecycle/query contracts.
- `framework/db/mysql.adapter.ts`: optional MySQL implementation and mutation guard.
- `framework/lifecycle/cleanup-registry.ts`: reverse-order cleanup with aggregated errors.
- `framework/diagnostics/redact.ts`: recursive sensitive-value redaction.
- `framework/diagnostics/collector.ts`: console, page, and network attachments.
- `framework/fixtures/test.ts`: single supported `test` and `expect` export.
- `framework/global.setup.ts`: framework bootstrap plus project setup/auth hooks.
- `tools/doctor.ts`: prerequisite and active-capability checks.
- `tools/generate.ts`: page/flow/spec skeleton generator with overwrite protection.
- `projects/newbee-mall/**`: relocated reference pages, flows, data, repositories, and specs.
- `examples/minimal/**`: dependency-free fixture/spec example.

## Task 0: Preserve the Existing Source Baseline

**Files:**
- Modify: `.gitignore`
- Add: all current framework source files listed by `git status --short`, excluding local tool state and secrets

- [ ] **Step 1: Extend local-only ignore rules**

Append these entries to `.gitignore`:

```gitignore
.codex/
.playwright-mcp/
.env.*.local
auth/**/*.json
```

Keep `.env.example` tracked. Keep `.env`, `.env.test`, reports, test results, videos, traces, and browser state ignored.

- [ ] **Step 2: Verify no secret or local-state file can be staged**

Run:

```bash
git check-ignore .env .env.test .codex .playwright-mcp auth/example.storageState.json
git status --short
```

Expected: every local path is reported by `git check-ignore`; `git status` lists only source, documentation, `.env.example`, lockfiles, and `.gitignore`.

- [ ] **Step 3: Run the existing static check before preserving the baseline**

Run: `npm run typecheck`

Expected: PASS. If it fails, stop and record the existing error before making framework changes.

- [ ] **Step 4: Commit the current source as the migration baseline**

```bash
git add .gitignore .env.example README.md auth clients config docs/framework-development-plan.md fixtures flows global.setup.ts package.json package-lock.json pages playwright.config.ts scripts test-data tests tsconfig.json utils
git diff --cached --name-only
git commit -m "chore: preserve initial Playwright framework baseline"
```

Expected: the staged file list contains no `.env`, `.codex`, `.playwright-mcp`, report, result, or authentication JSON file.

## Task 1: Establish Core Test Tooling

**Files:**
- Modify: `package.json`
- Modify: `tsconfig.json`
- Create: `vitest.config.ts`
- Create: `framework/config/smoke.test.ts`

- [ ] **Step 1: Add a failing core import test**

```ts
// framework/config/smoke.test.ts
import { describe, expect, it } from 'vitest';
import { loadConfig } from './load-config';

describe('framework core', () => {
  it('exports the configuration loader', () => {
    expect(loadConfig).toBeTypeOf('function');
  });
});
```

- [ ] **Step 2: Install unit-test and schema dependencies**

Run: `npm install zod@^3.25.0 && npm install -D vitest@^3.2.0`

- [ ] **Step 3: Add test scripts and Vitest configuration**

Add these scripts to `package.json`:

```json
"test:unit": "vitest run",
"test:unit:watch": "vitest",
"check": "npm run typecheck && npm run test:unit"
```

Create:

```ts
// vitest.config.ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['framework/**/*.test.ts', 'tools/**/*.test.ts'],
    environment: 'node',
    restoreMocks: true,
  },
});
```

Add `vitest.config.ts`, `framework/**/*.ts`, `projects/**/*.ts`, `examples/**/*.ts`, and `tools/**/*.ts` to `tsconfig.json#include`.

- [ ] **Step 4: Verify the test fails for the missing module**

Run: `npm run test:unit -- framework/config/smoke.test.ts`

Expected: FAIL because `./load-config` does not exist.

- [ ] **Step 5: Create the minimum loader export**

```ts
// framework/config/load-config.ts
export function loadConfig(): never {
  throw new Error('Configuration loader is not initialized');
}
```

- [ ] **Step 6: Verify the harness passes**

Run: `npm run test:unit -- framework/config/smoke.test.ts`

Expected: one passing test.

- [ ] **Step 7: Commit**

```bash
git add package.json package-lock.json tsconfig.json vitest.config.ts framework/config
git commit -m "test: add framework unit test harness"
```

## Task 2: Implement Typed Multi-Environment Configuration

**Files:**
- Replace: `framework/config/load-config.ts`
- Create: `framework/config/schema.ts`
- Create: `framework/config/types.ts`
- Create: `framework/config/load-config.test.ts`
- Modify: `.env.example`

- [ ] **Step 1: Write failing precedence and optional-module tests**

```ts
// framework/config/load-config.test.ts
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { loadConfig } from './load-config';

const originalEnv = { ...process.env };
afterEach(() => {
  process.env = { ...originalEnv };
});

describe('loadConfig', () => {
  it('lets process variables override the selected environment file', () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-config-'));
    fs.writeFileSync(path.join(cwd, '.env.test'), 'BASE_URL=http://file.example\n');
    process.env.TEST_ENV = 'test';
    process.env.BASE_URL = 'http://ci.example';

    expect(loadConfig({ cwd }).baseUrl).toBe('http://ci.example/');
  });

  it('does not require database variables while DB is disabled', () => {
    process.env.BASE_URL = 'http://app.example';
    process.env.DB_ENABLED = 'false';

    expect(loadConfig({ cwd: '/missing' }).db.enabled).toBe(false);
  });

  it('reports all required database values when DB is enabled', () => {
    process.env.BASE_URL = 'http://app.example';
    process.env.DB_ENABLED = 'true';

    expect(() => loadConfig({ cwd: '/missing' })).toThrow(/DB_HOST[\s\S]*DB_USER[\s\S]*DB_PASSWORD[\s\S]*DB_NAME/);
  });
});
```

- [ ] **Step 2: Run tests and confirm missing behavior**

Run: `npm run test:unit -- framework/config/load-config.test.ts`

Expected: FAIL because the stub loader throws.

- [ ] **Step 3: Implement schema and loader**

```ts
// framework/config/schema.ts
import { z } from 'zod';

const booleanValue = z.enum(['true', 'false']).default('false').transform((value) => value === 'true');
const urlValue = z.string().url().transform((value) => new URL(value).toString());

export const rawConfigSchema = z.object({
  TEST_ENV: z.enum(['dev', 'test', 'staging']).default('test'),
  APP_ENV: z.string().default('test'),
  BASE_URL: urlValue,
  AUTH_ENABLED: booleanValue,
  API_ENABLED: booleanValue,
  API_BASE_URL: z.string().url().optional(),
  DB_ENABLED: booleanValue,
  DB_HOST: z.string().min(1).optional(),
  DB_PORT: z.coerce.number().int().min(1).max(65535).default(3306),
  DB_USER: z.string().min(1).optional(),
  DB_PASSWORD: z.string().min(1).optional(),
  DB_NAME: z.string().min(1).optional(),
}).superRefine((value, context) => {
  if (value.DB_ENABLED) {
    for (const key of ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'] as const) {
      if (!value[key]) context.addIssue({ code: 'custom', path: [key], message: `${key} is required when DB_ENABLED=true` });
    }
  }
});
```

```ts
// framework/config/types.ts
export interface FrameworkConfig {
  testEnv: 'dev' | 'test' | 'staging';
  appEnv: string;
  baseUrl: string;
  auth: { enabled: boolean };
  api: { enabled: boolean; baseUrl: string };
  db: { enabled: boolean; host?: string; port: number; user?: string; password?: string; database?: string };
}
```

```ts
// framework/config/load-config.ts
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { rawConfigSchema } from './schema';
import type { FrameworkConfig } from './types';

export function loadConfig(options: { cwd?: string; env?: NodeJS.ProcessEnv } = {}): FrameworkConfig {
  const cwd = options.cwd ?? process.cwd();
  const source = options.env ?? process.env;
  const testEnv = source.TEST_ENV ?? 'test';
  const envPath = path.join(cwd, `.env.${testEnv}`);
  const fileValues = fs.existsSync(envPath) ? dotenv.parse(fs.readFileSync(envPath)) : {};
  const parsed = rawConfigSchema.parse({ ...fileValues, ...source });
  return {
    testEnv: parsed.TEST_ENV,
    appEnv: parsed.APP_ENV,
    baseUrl: parsed.BASE_URL,
    auth: { enabled: parsed.AUTH_ENABLED },
    api: { enabled: parsed.API_ENABLED, baseUrl: parsed.API_BASE_URL ?? parsed.BASE_URL },
    db: { enabled: parsed.DB_ENABLED, host: parsed.DB_HOST, port: parsed.DB_PORT, user: parsed.DB_USER, password: parsed.DB_PASSWORD, database: parsed.DB_NAME },
  };
}
```

Update `.env.example` so only `BASE_URL` is active and optional sections are documented with `*_ENABLED=false`.

- [ ] **Step 4: Verify configuration tests and types**

Run: `npm run test:unit -- framework/config/load-config.test.ts && npm run typecheck`

Expected: all configuration tests pass and TypeScript reports no errors.

- [ ] **Step 5: Commit**

```bash
git add framework/config .env.example
git commit -m "feat: add typed multi-environment configuration"
```

## Task 3: Add Cleanup Lifecycle

**Files:**
- Create: `framework/lifecycle/cleanup-registry.ts`
- Create: `framework/lifecycle/cleanup-registry.test.ts`

- [ ] **Step 1: Write failing reverse-order and aggregation tests**

```ts
import { describe, expect, it } from 'vitest';
import { CleanupRegistry, CleanupRegistryError } from './cleanup-registry';

describe('CleanupRegistry', () => {
  it('runs registered cleanup in reverse order', async () => {
    const calls: string[] = [];
    const registry = new CleanupRegistry();
    registry.register('user', async () => { calls.push('user'); });
    registry.register('order', async () => { calls.push('order'); });
    await registry.run();
    expect(calls).toEqual(['order', 'user']);
  });

  it('runs every cleanup and aggregates failures', async () => {
    const registry = new CleanupRegistry();
    registry.register('first', async () => { throw new Error('first failed'); });
    registry.register('second', async () => { throw new Error('second failed'); });
    await expect(registry.run()).rejects.toBeInstanceOf(CleanupRegistryError);
  });
});
```

- [ ] **Step 2: Verify RED**

Run: `npm run test:unit -- framework/lifecycle/cleanup-registry.test.ts`

Expected: FAIL because the registry module is missing.

- [ ] **Step 3: Implement the registry**

```ts
export class CleanupRegistryError extends Error {
  constructor(readonly failures: Array<{ name: string; error: unknown }>) {
    super(`Cleanup failed: ${failures.map(({ name }) => name).join(', ')}`);
  }
}

export class CleanupRegistry {
  private readonly actions: Array<{ name: string; run: () => Promise<void> }> = [];

  register(name: string, run: () => Promise<void>): void {
    this.actions.push({ name, run });
  }

  async run(): Promise<void> {
    const failures: Array<{ name: string; error: unknown }> = [];
    for (const action of [...this.actions].reverse()) {
      try { await action.run(); } catch (error) { failures.push({ name: action.name, error }); }
    }
    if (failures.length) throw new CleanupRegistryError(failures);
  }
}
```

- [ ] **Step 4: Verify GREEN and commit**

Run: `npm run test:unit -- framework/lifecycle/cleanup-registry.test.ts`

Expected: two passing tests.

```bash
git add framework/lifecycle
git commit -m "feat: add deterministic test cleanup registry"
```

## Task 4: Add Multi-Role Authentication Contracts

**Files:**
- Create: `framework/auth/types.ts`
- Create: `framework/auth/storage-state.ts`
- Create: `framework/auth/storage-state.test.ts`
- Create: `framework/auth/manager.ts`
- Create: `framework/auth/manager.test.ts`

- [ ] **Step 1: Write failing state-isolation test**

```ts
import { expect, it } from 'vitest';
import { storageStatePath } from './storage-state';

it('isolates state by environment, role, and account', () => {
  expect(storageStatePath('staging', 'buyer', 'alice@example.com')).toBe(
    'auth/staging/buyer/alice-example-com.storageState.json',
  );
});
```

- [ ] **Step 2: Verify RED, then implement contracts and path generation**

Run: `npm run test:unit -- framework/auth/storage-state.test.ts`

Expected: FAIL because the module is missing.

```ts
// framework/auth/types.ts
import type { Browser, BrowserContext, Page } from '@playwright/test';

export interface AuthAccount { id: string; username: string; password: string }
export interface AuthAdapter {
  authenticate(page: Page, account: AuthAccount): Promise<void>;
  isAuthenticated(context: BrowserContext, account: AuthAccount): Promise<boolean>;
}
export interface RoleConfig { adapter: AuthAdapter; accounts: AuthAccount[] }
export interface AuthManagerOptions { browser: Browser; environment: string; roles: Record<string, RoleConfig>; authDir?: string }
```

```ts
// framework/auth/storage-state.ts
import path from 'node:path';
const safe = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export function storageStatePath(environment: string, role: string, accountId: string, authDir = 'auth'): string {
  return path.join(authDir, safe(environment), safe(role), `${safe(accountId)}.storageState.json`);
}
```

- [ ] **Step 3: Write the manager test before implementation**

Create `manager.test.ts` with fake browser/context objects and assert that `ensureState('buyer', 'alice')` calls the adapter and writes the expected state only when the cached context fails `isAuthenticated`.

- [ ] **Step 4: Implement `AuthManager.ensureState`**

The implementation must resolve the role/account, create the state directory, validate an existing state in a temporary context, delete stale state, authenticate in a clean context, save state, close every context in `finally`, and return the path. Unknown role/account errors must name the invalid value.

- [ ] **Step 5: Verify auth behavior and commit**

Run: `npm run test:unit -- framework/auth && npm run typecheck`

Expected: storage-state and manager suites pass.

```bash
git add framework/auth
git commit -m "feat: add extensible multi-role authentication"
```

## Task 5: Add Optional Database Contracts and MySQL Adapter

**Files:**
- Create: `framework/db/types.ts`
- Create: `framework/db/sql-guard.ts`
- Create: `framework/db/sql-guard.test.ts`
- Create: `framework/db/mysql.adapter.ts`
- Modify: `framework/config/types.ts`

- [ ] **Step 1: Write failing production mutation tests**

```ts
import { describe, expect, it } from 'vitest';
import { assertSqlAllowed } from './sql-guard';

describe('assertSqlAllowed', () => {
  it.each(['UPDATE users SET name=?', 'DELETE FROM users', 'TRUNCATE TABLE users', 'DROP TABLE users'])(
    'rejects production mutation: %s',
    (sql) => expect(() => assertSqlAllowed(sql, 'prod')).toThrow(/production/i),
  );
  it('allows selects in production', () => expect(() => assertSqlAllowed('SELECT 1', 'prod')).not.toThrow());
});
```

- [ ] **Step 2: Verify RED and implement the guard**

Run: `npm run test:unit -- framework/db/sql-guard.test.ts`

Expected: FAIL because the guard is missing.

```ts
export function assertSqlAllowed(sql: string, appEnv: string): void {
  const statement = sql.trim().replace(/^\/\*[\s\S]*?\*\//, '').replace(/^--.*$/gm, '').trim().toUpperCase();
  if (appEnv === 'prod' && /^(UPDATE|DELETE|TRUNCATE|DROP)\b/.test(statement)) {
    throw new Error('Database mutation is forbidden in production');
  }
}
```

- [ ] **Step 3: Implement database types and MySQL adapter**

```ts
// framework/db/types.ts
export interface DatabaseAdapter<Row = unknown, Result = unknown> {
  connect(): Promise<void>;
  query<T extends Row>(sql: string, params?: readonly unknown[]): Promise<T[]>;
  execute(sql: string, params?: readonly unknown[]): Promise<Result>;
  close(): Promise<void>;
}
```

Move the reusable pool behavior from `clients/db/db.client.ts` into `MysqlAdapter`, inject `FrameworkConfig['db']` and `appEnv` through its constructor, call `assertSqlAllowed` before execution, and remove direct imports of the old global `env` object.

- [ ] **Step 4: Verify and commit**

Run: `npm run test:unit -- framework/db && npm run typecheck`

Expected: guard tests pass and the adapter type-checks.

```bash
git add framework/db framework/config/types.ts
git commit -m "feat: add optional guarded MySQL adapter"
```

## Task 6: Add Redaction, Diagnostics, and Optional API Client

**Files:**
- Create: `framework/diagnostics/redact.ts`
- Create: `framework/diagnostics/redact.test.ts`
- Create: `framework/diagnostics/collector.ts`
- Create: `framework/api/api-client.ts`
- Create: `framework/api/api-client.test.ts`

- [ ] **Step 1: Write failing recursive-redaction test**

```ts
import { expect, it } from 'vitest';
import { redact } from './redact';

it('redacts nested credentials and authorization headers', () => {
  expect(redact({ password: 'secret', headers: { Authorization: 'Bearer abc' }, value: 'ok' })).toEqual({
    password: '[REDACTED]', headers: { Authorization: '[REDACTED]' }, value: 'ok',
  });
});
```

- [ ] **Step 2: Verify RED, implement recursive redaction, and verify GREEN**

Run: `npm run test:unit -- framework/diagnostics/redact.test.ts`

Expected: FAIL because `redact` is missing.

Implement `redact(value, sensitiveKeys = [])` to traverse arrays and plain objects, replacing case-insensitive keys matching `password`, `authorization`, `token`, `cookie`, `secret`, plus configured keys. Preserve primitive values and guard circular references with a `WeakSet`.

Run: `npm run test:unit -- framework/diagnostics/redact.test.ts`

Expected: PASS.

- [ ] **Step 3: Implement bounded diagnostics collector**

`DiagnosticsCollector.attach(page, testInfo)` must register `console`, `pageerror`, and `requestfailed` listeners, retain at most 100 entries with response/request text capped at 4 KiB, and attach redacted JSON as `diagnostics.json` during `dispose()`. It must remove all listeners during disposal.

- [ ] **Step 4: Test and implement API client lifecycle**

Write `api-client.test.ts` using a fake `APIRequestContext`; assert common headers are merged, non-2xx responses throw a message containing status/method/URL, and `dispose()` is forwarded exactly once. Implement `ApiClient.create(playwright.request, config, headers)` and `request(method, path, options)` around `APIRequestContext.fetch`.

- [ ] **Step 5: Verify and commit**

Run: `npm run test:unit -- framework/diagnostics framework/api && npm run typecheck`

Expected: all diagnostics/API tests pass.

```bash
git add framework/diagnostics framework/api
git commit -m "feat: add redacted diagnostics and API client"
```

## Task 7: Define Project Adapters and Compose Fixtures

**Files:**
- Create: `framework/project/project.config.ts`
- Create: `framework/project/active-project.ts`
- Create: `framework/fixtures/test.ts`
- Create: `framework/fixtures/test.test.ts`
- Create: `framework/global.setup.ts`
- Modify: `playwright.config.ts`

- [ ] **Step 1: Write failing fixture option test**

Test that exported `test` accepts `role` and `accountId`, creates no DB/API client when disabled, exposes a cleanup registry, and attaches cleanup failures without replacing an existing test error. Use Vitest mocks only at Playwright resource boundaries.

- [ ] **Step 2: Define the project contract**

```ts
import type { FullConfig } from '@playwright/test';
import type { RoleConfig } from '../auth/types';
import type { FrameworkConfig } from '../config/types';
import type { DatabaseAdapter } from '../db/types';

export interface ProjectAdapter {
  name: string;
  roles?: Record<string, RoleConfig>;
  createDatabase?: (config: FrameworkConfig) => DatabaseAdapter;
  setup?: (config: FrameworkConfig, fullConfig: FullConfig) => Promise<void>;
  teardown?: (config: FrameworkConfig) => Promise<void>;
}
```

`active-project.ts` loads `PROJECT_CONFIG` with `path.resolve`, validates a default export, and falls back to `{ name: 'minimal' }` when the variable is absent.

- [ ] **Step 3: Implement composed fixtures**

Export `test` and `expect`. Add worker options `role?: string` and `accountId?: string`, plus fixtures `config`, `cleanup`, optional `api`, and optional `db`. Only initialize enabled capabilities. Auth state selection happens before context creation through Playwright fixture options, not by mutating a live context.

- [ ] **Step 4: Implement framework global setup**

Load configuration and active project once. Invoke project setup and use `AuthManager` to materialize configured role/account states only when authentication is enabled. Do not import newbee-mall pages from the core.

- [ ] **Step 5: Update Playwright configuration**

Use `loadConfig()` for `baseURL`, point `globalSetup` to `framework/global.setup.ts`, add JUnit output at `test-results/junit.xml`, retain HTML/list reporters, and keep failure traces/screenshots/video.

- [ ] **Step 6: Verify and commit**

Run: `npm run test:unit -- framework/fixtures && npm run typecheck`

Expected: fixture tests pass and Playwright configuration type-checks.

```bash
git add framework/project framework/fixtures framework/global.setup.ts playwright.config.ts
git commit -m "feat: compose optional framework fixtures"
```

## Task 8: Add Doctor and Skeleton Generators

**Files:**
- Create: `tools/doctor.ts`
- Create: `tools/doctor.test.ts`
- Create: `tools/generate.ts`
- Create: `tools/generate.test.ts`
- Modify: `package.json`

- [ ] **Step 1: Write failing generator tests**

Test `generate('page', 'Login', cwd)` creates `pages/login.page.ts` exporting `LoginPage`, `generate('flow', 'Checkout', cwd)` creates `flows/checkout.flow.ts`, `generate('spec', 'checkout', cwd)` creates `tests/checkout.spec.ts`, invalid names fail, and a second invocation refuses to overwrite.

- [ ] **Step 2: Implement deterministic templates**

Use `fs.mkdirSync({ recursive: true })` and `fs.writeFileSync({ flag: 'wx' })`. Generated page classes extend `BasePage`, flow classes accept `Page`, and specs import from `../framework/fixtures/test`. Convert PascalCase input to kebab-case filenames and PascalCase exports.

- [ ] **Step 3: Write failing doctor tests**

Inject filesystem, fetch, and environment dependencies into `runDoctor`. Assert it reports configuration errors, unreachable `BASE_URL`, missing Chromium executable, and missing MySQL values only when DB is enabled. Assert the success result has `ok: true`.

- [ ] **Step 4: Implement doctor checks and scripts**

The CLI prints one line per check and exits `1` if any check fails. Add:

```json
"doctor": "tsx tools/doctor.ts",
"generate:page": "tsx tools/generate.ts page",
"generate:flow": "tsx tools/generate.ts flow",
"generate:spec": "tsx tools/generate.ts spec"
```

- [ ] **Step 5: Verify and commit**

Run: `npm run test:unit -- tools && npm run typecheck`

Expected: doctor and generator suites pass.

```bash
git add tools package.json package-lock.json
git commit -m "feat: add project doctor and code generators"
```

## Task 9: Migrate newbee-mall into a Reference Adapter

**Files:**
- Create: `projects/newbee-mall/project.config.ts`
- Move: `pages/**` to `projects/newbee-mall/pages/**`
- Move: `flows/**` to `projects/newbee-mall/flows/**`
- Move: `clients/db/*repository.ts` to `projects/newbee-mall/repositories/**`
- Move: `test-data/**` to `projects/newbee-mall/data/**`
- Move: `tests/smoke/mall-order-flow.spec.ts` to `projects/newbee-mall/specs/mall-order-flow.spec.ts`
- Move: `scripts/seed-test-data.ts` to `projects/newbee-mall/scripts/seed-test-data.ts`
- Move: `scripts/clean-test-data.ts` to `projects/newbee-mall/scripts/clean-test-data.ts`
- Delete: `config/env.ts`
- Delete: `fixtures/base.fixture.ts`
- Delete: `global.setup.ts`

- [ ] **Step 1: Add a failing adapter boundary test**

Create `projects/newbee-mall/project.config.test.ts` and assert the adapter declares `buyer` and `admin` roles, creates `MysqlAdapter` only from passed framework configuration, and contains no import from root `config/env.ts`.

- [ ] **Step 2: Move project-owned files without behavior changes**

Use `git mv` for tracked paths. Update imports to use `framework/fixtures/test`, `framework/db/mysql.adapter`, and project-relative modules. Repository constructors accept `DatabaseAdapter<RowDataPacket, ResultSetHeader>` instead of the former concrete client.

- [ ] **Step 3: Implement newbee-mall auth adapters**

Move current mall/admin login behavior into two `AuthAdapter` implementations. Credentials come from role account definitions in `project.config.ts`; project-only variables are validated by the adapter with explicit names. CAPTCHA/manual behavior remains inside this adapter and never enters `framework/auth`.

- [ ] **Step 4: Update test and script commands**

Set `PROJECT_CONFIG=projects/newbee-mall/project.config.ts` and `--config projects/newbee-mall/playwright.config.ts` in reference-only scripts. Keep generic root commands pointed at the minimal example.

- [ ] **Step 5: Verify project boundary**

Run: `npm run test:unit -- projects/newbee-mall/project.config.test.ts && npm run typecheck`

Expected: adapter test and typecheck pass. Run the external smoke only when its Web service and MySQL are reachable; otherwise record it as environment-blocked rather than weakening assertions.

- [ ] **Step 6: Commit**

```bash
git add framework projects package.json playwright.config.ts
git rm config/env.ts fixtures/base.fixture.ts global.setup.ts
git commit -m "refactor: isolate newbee mall reference adapter"
```

## Task 10: Add Minimal Example, Documentation, and CI Contract

**Files:**
- Create: `examples/minimal/pages/home.page.ts`
- Create: `examples/minimal/flows/home.flow.ts`
- Create: `examples/minimal/tests/home.spec.ts`
- Create: `examples/minimal/server.ts`
- Create: `examples/minimal/project.config.ts`
- Create: `.github/workflows/e2e.yml`
- Modify: `README.md`
- Modify: `.gitignore`
- Modify: `package.json`

- [ ] **Step 1: Write the minimal browser scenario**

The local server returns a page with `<h1>Playwright template ready</h1>` and a link with `data-testid="docs-link"`. `HomePage` owns these locators, `HomeFlow.openDocumentation()` composes navigation, and the spec imports only `test/expect`, the flow, and page objects.

- [ ] **Step 2: Add start-and-test commands**

Use Playwright `webServer` to run `tsx examples/minimal/server.ts` on port `4173`. Root `npm test` runs the minimal example with `BASE_URL=http://127.0.0.1:4173`, no auth, no API, and no DB.

- [ ] **Step 3: Document the clone workflow and extension rules**

README must include installation, `.env.<TEST_ENV>`, `doctor`, generator usage, Page/Flow/Spec examples, role selection, optional API/DB activation, cleanup registration, locator/wait rules, artifact locations, and the newbee-mall reference commands.

- [ ] **Step 4: Add platform-neutral CI example**

The workflow runs `npm ci`, installs Chromium, runs `npm run check`, runs the minimal Playwright suite, and always uploads `playwright-report`, `test-results`, and JUnit XML. It must not contain newbee-mall credentials.

- [ ] **Step 5: Verify the complete template**

Run:

```bash
npm run check
npm run doctor
npm test
npm run generate:page -- VerificationProbe
test -f pages/verification-probe.page.ts
rm pages/verification-probe.page.ts
git status --short
```

Expected: typecheck, unit tests, doctor, and minimal E2E pass; the generator creates the expected file; Git status shows only intended implementation changes.

- [ ] **Step 6: Commit**

```bash
git add examples .github README.md .gitignore package.json playwright.config.ts
git commit -m "docs: deliver cloneable Playwright template"
```

## Final Verification

- [ ] Run `npm run check`; expect zero type errors and all unit tests passing.
- [ ] Run `npm test`; expect the minimal example to pass without auth, API, or database variables.
- [ ] Run `TEST_ENV=test npm run doctor`; expect every required core check to pass.
- [ ] Run `DB_ENABLED=true npm run doctor` without DB variables; expect an actionable non-zero failure listing all missing DB keys.
- [ ] Run the three generators in a temporary directory; expect valid typed files and overwrite rejection.
- [ ] Search `framework/` for `newbee`, `mall`, table names, and project credentials; expect no matches.
- [ ] Search reports from the unit/E2E run for configured secrets; expect no matches.
- [ ] When newbee-mall services are available, run its smoke command and confirm the existing order scenario passes.
