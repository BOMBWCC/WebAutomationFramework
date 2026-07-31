# Framework Hardening, SauceDemo Reference, and Documentation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the five reviewed framework defects, replace newbee-mall with a stable SauceDemo reference project, and publish concise English and Chinese documentation.

**Architecture:** Keep `framework/` reusable, retain `examples/minimal/` as the deterministic CI target, and place the external SauceDemo journey under `projects/saucedemo/`. Each defect is fixed through a focused regression test before implementation; public documentation is bilingual and command-identical.

**Tech Stack:** TypeScript 5.9, Playwright Test 1.60, Vitest 3.2, pnpm 11.5

## Global Constraints

- Default CI must not depend on SauceDemo or any external website.
- Active commands and runtime guidance must use pnpm, never npm or npx.
- Every production behavior change must follow red-green-refactor.
- SauceDemo credentials must come from environment configuration and must never be committed or logged.
- `projects/newbee-mall` must be removed; reusable MySQL framework support must remain.
- Historical files under `docs/superpowers/specs` and `docs/superpowers/plans` must not be rewritten.
- Stage and commit only the exact files named by each task so the existing pnpm migration remains isolated until its integration task.

---

### Task 1: Preserve Nested API Base Paths

**Files:**
- Modify: `framework/api/api-client.test.ts`
- Modify: `framework/api/api-client.ts`

**Interfaces:**
- Consumes: `new ApiClient(context, baseUrl, commonHeaders?)`
- Produces: `request(method, requestPath, options?)` resolving paths relative to the complete base URL directory

- [ ] **Step 1: Write the failing regression test**

Add this case to `framework/api/api-client.test.ts`:

```ts
it.each([
  ['http://api.example/v1', '/users'],
  ['http://api.example/v1/', 'users'],
])('preserves a nested API base path for %s + %s', async (baseUrl, requestPath) => {
  const context = {
    fetch: vi.fn(async () => response(true, 200)),
    dispose: vi.fn(async () => undefined),
  } as unknown as APIRequestContext;
  const client = new ApiClient(context, baseUrl);

  await client.request('GET', requestPath);

  expect(context.fetch).toHaveBeenCalledWith(
    'http://api.example/v1/users',
    expect.objectContaining({ method: 'GET' }),
  );
});
```

- [ ] **Step 2: Verify RED**

Run: `pnpm run test:unit -- framework/api/api-client.test.ts`

Expected: the case with base URL lacking a trailing slash fails with a received URL of `http://api.example/users`.

- [ ] **Step 3: Normalize the base URL once**

Change the constructor to store a directory URL:

```ts
private readonly baseUrl: string;

constructor(
  private readonly context: APIRequestContext,
  baseUrl: string,
  private readonly commonHeaders: Record<string, string> = {},
) {
  this.baseUrl = `${baseUrl.replace(/\/+$/, '')}/`;
}
```

Keep request paths relative with `requestPath.replace(/^\/+/, '')`.

- [ ] **Step 4: Verify GREEN**

Run: `pnpm run test:unit -- framework/api/api-client.test.ts`

Expected: all API client tests pass.

- [ ] **Step 5: Commit only the API fix**

```bash
git add framework/api/api-client.ts framework/api/api-client.test.ts
git commit -m "fix: preserve nested API base paths"
```

---

### Task 2: Redact Credentials Embedded in Diagnostic Strings

**Files:**
- Modify: `framework/diagnostics/redact.test.ts`
- Modify: `framework/diagnostics/redact.ts`

**Interfaces:**
- Consumes: `redact(value: unknown, sensitiveKeys?: string[]): unknown`
- Produces: the same shape with sensitive object properties, URL parameters, bearer tokens, and credential assignments masked

- [ ] **Step 1: Write failing value-redaction tests**

Add separate tests asserting:

```ts
expect(
  redact('GET https://app.example/callback?token=abc123&next=%2Fhome'),
).toBe('GET https://app.example/callback?token=%5BREDACTED%5D&next=%2Fhome');

expect(redact('Authorization: Bearer abc.def.ghi')).toBe(
  'Authorization: [REDACTED]',
);

expect(redact('tenantKey=secret-value status=failed', ['tenantKey'])).toBe(
  'tenantKey=[REDACTED] status=failed',
);
```

- [ ] **Step 2: Verify RED**

Run: `pnpm run test:unit -- framework/diagnostics/redact.test.ts`

Expected: all three new expectations receive their original unredacted strings.

- [ ] **Step 3: Implement string-value redaction**

Add a focused helper that:

```ts
function redactString(value: string, keys: string[]): string {
  let result = value.replace(/authorization\s*:\s*bearer\s+[^\s,;]+/gi, 'Authorization: [REDACTED]');
  for (const key of keys) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    result = result.replace(
      new RegExp(`(${escaped}\\s*[:=]\\s*)([^&\\s,;]+)`, 'gi'),
      '$1[REDACTED]',
    );
  }
  return result;
}
```

Call `redactString` from the primitive-string branch. Ensure URL query values remain URL encoded as asserted; if the generic assignment replacement cannot preserve this reliably, parse detected HTTP URLs with `URL`, redact matching search parameters, and replace only the URL substring.

- [ ] **Step 4: Verify GREEN and existing circular handling**

Run: `pnpm run test:unit -- framework/diagnostics/redact.test.ts framework/diagnostics/collector.test.ts`

Expected: all diagnostic tests pass.

- [ ] **Step 5: Commit only diagnostic files**

```bash
git add framework/diagnostics/redact.ts framework/diagnostics/redact.test.ts
git commit -m "fix: redact credentials from diagnostic strings"
```

---

### Task 3: Make Storage-State Paths Collision Resistant

**Files:**
- Modify: `framework/auth/storage-state.test.ts`
- Modify: `framework/auth/storage-state.ts`

**Interfaces:**
- Consumes: `storageStatePath(environment, role, accountId, authDir?)`
- Produces: readable deterministic path segments with an eight-character SHA-256 suffix

- [ ] **Step 1: Write collision regression tests**

Add tests proving:

```ts
const first = storageStatePath('test', 'buyer', 'a@b');
const second = storageStatePath('test', 'buyer', 'a-b');
expect(first).not.toBe(second);
expect(storageStatePath('测试', '买家', '用户甲')).not.toContain('/.storageState.json');
expect(storageStatePath('test', 'buyer', 'alice')).toBe(
  storageStatePath('test', 'buyer', 'alice'),
);
```

Update the existing exact-path assertion to match the new hashed format using `toMatch` instead of hard-coding a hash generated inside the test.

- [ ] **Step 2: Verify RED**

Run: `pnpm run test:unit -- framework/auth/storage-state.test.ts`

Expected: `a@b` and `a-b` collide with the current implementation.

- [ ] **Step 3: Add a hashed segment helper**

Use `createHash` from `node:crypto`:

```ts
function safeSegment(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'value';
  const hash = createHash('sha256').update(value).digest('hex').slice(0, 8);
  return `${slug}-${hash}`;
}
```

- [ ] **Step 4: Verify GREEN**

Run: `pnpm run test:unit -- framework/auth/storage-state.test.ts framework/auth/manager.test.ts`

Expected: storage and manager tests pass after updating manager-test expected paths to call `storageStatePath` rather than duplicate filenames.

- [ ] **Step 5: Commit storage path changes**

```bash
git add framework/auth/storage-state.ts framework/auth/storage-state.test.ts framework/auth/manager.test.ts
git commit -m "fix: isolate authentication state filenames"
```

---

### Task 4: Protect Authentication Locks with Heartbeats and Ownership

**Files:**
- Modify: `framework/auth/types.ts`
- Modify: `framework/auth/manager.test.ts`
- Modify: `framework/auth/manager.ts`

**Interfaces:**
- Extends `AuthManagerOptions` with optional `lockTimeoutMs`, `staleLockMs`, and `heartbeatMs` testable timing overrides
- Keeps `ensureState(roleName, accountId?)` unchanged for callers

- [ ] **Step 1: Write a failing ownership test**

Construct a lock file with `{ "owner": "successor" }`, invoke the extracted owner-aware cleanup for a different token through an authentication completion path, and assert the successor lock still exists. Keep the test against observable filesystem behavior rather than a mocked removal call.

- [ ] **Step 2: Write a failing heartbeat test**

Use timing overrides such as `staleLockMs: 80` and `heartbeatMs: 10`; keep authentication pending for more than 80 ms, start a second `ensureState`, then release authentication. Assert `authenticate` runs once and both calls return the same state path.

- [ ] **Step 3: Verify RED**

Run: `pnpm run test:unit -- framework/auth/manager.test.ts`

Expected: the current stale-lock implementation starts authentication twice or deletes the successor lock.

- [ ] **Step 4: Implement token ownership and heartbeat**

Generate an owner token with `randomUUID()`. Write `{ owner, pid, createdAt }` after acquiring the file handle. Start an interval that calls `fs.utimes(lockPath, now, now)` every `heartbeatMs`; call `.unref()` so it does not retain the process. In cleanup, clear the interval, close the handle, read the lock JSON, and remove it only when `owner` matches. Treat a missing lock as already cleaned.

Use defaults of 60 seconds to wait, 120 seconds before considering a non-refreshed lock stale, and 30 seconds between heartbeats. Timing overrides are clamped so `heartbeatMs < staleLockMs`.

- [ ] **Step 5: Verify GREEN**

Run: `pnpm run test:unit -- framework/auth/manager.test.ts`

Expected: creation, reuse, concurrent creation, heartbeat, and ownership tests pass with no leaked lock files.

- [ ] **Step 6: Commit authentication locking**

```bash
git add framework/auth/types.ts framework/auth/manager.ts framework/auth/manager.test.ts
git commit -m "fix: retain ownership of authentication locks"
```

---

### Task 5: Report HTTP Failures and pnpm Recovery Commands

**Files:**
- Modify: `tools/doctor.test.ts`
- Modify: `tools/doctor.ts`

**Interfaces:**
- Consumes: `runDoctor({ fetch })` where fetch returns `{ ok, status? }`
- Produces: unsuccessful `baseURL` check for HTTP 4xx/5xx

- [ ] **Step 1: Write a failing HTTP-status test**

```ts
it('fails when the target responds with an HTTP error', async () => {
  const result = await runDoctor({
    cwd: '/missing',
    env: { BASE_URL: 'http://app.example' },
    browserExecutableExists: () => true,
    fetch: async () => ({ ok: false, status: 503 }),
  });

  expect(result.ok).toBe(false);
  expect(result.checks).toContainEqual(
    expect.objectContaining({ name: 'baseURL', ok: false, message: expect.stringContaining('503') }),
  );
});
```

- [ ] **Step 2: Verify RED**

Run: `pnpm run test:unit -- tools/doctor.test.ts`

Expected: `result.ok` is incorrectly true.

- [ ] **Step 3: Use the response status and update guidance**

Set the check's `ok` field to `response.ok`. Use a success message for OK responses and `returned HTTP ${status ?? 'error'}` for failures. Change the browser recovery command to `pnpm exec playwright install chromium`.

- [ ] **Step 4: Verify GREEN**

Run: `pnpm run test:unit -- tools/doctor.test.ts`

Expected: all doctor tests pass.

- [ ] **Step 5: Commit doctor changes**

```bash
git add tools/doctor.ts tools/doctor.test.ts
git commit -m "fix: fail doctor checks on HTTP errors"
```

---

### Task 6: Replace newbee-mall with the SauceDemo Reference

**Files:**
- Delete: `projects/newbee-mall/**`
- Create: `projects/saucedemo/config.ts`
- Create: `projects/saucedemo/config.test.ts`
- Create: `projects/saucedemo/auth.adapter.ts`
- Create: `projects/saucedemo/project.config.ts`
- Create: `projects/saucedemo/project.config.test.ts`
- Create: `projects/saucedemo/playwright.config.ts`
- Create: `projects/saucedemo/fixtures/test.ts`
- Create: `projects/saucedemo/flows/checkout.flow.ts`
- Create: `projects/saucedemo/pages/login.page.ts`
- Create: `projects/saucedemo/pages/inventory.page.ts`
- Create: `projects/saucedemo/pages/cart.page.ts`
- Create: `projects/saucedemo/pages/checkout.page.ts`
- Create: `projects/saucedemo/specs/checkout.spec.ts`
- Modify: `.env.example`
- Modify: `package.json`

**Interfaces:**
- Produces: project adapter role `shopper`
- Produces: `SauceDemoCheckoutFlow.completeOrder(input): Promise<{ productName: string }>`
- Produces scripts `auth:saucedemo`, `test:saucedemo`, and `test:saucedemo:headed`

- [ ] **Step 1: Write failing SauceDemo configuration tests**

Test that environment-file values are loaded, process values override the file, URLs are normalized, and one error lists all missing keys without secret values. Test `createSauceDemoProject` exposes one `shopper` account and does not expose a database factory.

- [ ] **Step 2: Verify RED**

Run: `pnpm run test:unit -- projects/saucedemo`

Expected: imports fail because the SauceDemo modules do not exist.

- [ ] **Step 3: Implement configuration and project adapter**

Define:

```ts
export interface SauceDemoEnvironment {
  baseUrl: string;
  username: string;
  password: string;
  productName: string;
}

export function loadSauceDemoEnvironment(
  source: NodeJS.ProcessEnv = process.env,
  cwd = process.cwd(),
): SauceDemoEnvironment;

export function createSauceDemoProject(source: Record<string, string | undefined>): ProjectAdapter;
```

Required variables are `SAUCEDEMO_BASE_URL`, `SAUCEDEMO_USERNAME`, and `SAUCEDEMO_PASSWORD`; `SAUCEDEMO_PRODUCT_NAME` defaults to `Sauce Labs Backpack`.

- [ ] **Step 4: Implement Page Objects with stable selectors**

Use `getByTestId` or `[data-test="..."]` for:

- Login: `username`, `password`, `login-button`, `error`.
- Inventory: product item by text and its `add-to-cart-*` button, `shopping-cart-link`.
- Cart: `cart-item`, `checkout`.
- Checkout: `firstName`, `lastName`, `postalCode`, `continue`, `finish`, `complete-header`.

Page methods perform single-page actions and visibility checks only. No Page Object performs cross-page orchestration.

- [ ] **Step 5: Implement authentication and checkout flow**

`SauceDemoAuthAdapter.authenticate` opens `/`, logs in, and waits for `/inventory.html`. `isAuthenticated` opens `/inventory.html` in the supplied context and returns true only when the inventory list is visible and the page remains off `/`.

`completeOrder` accepts `{ productName, firstName, lastName, postalCode }`, adds the product, validates it in the cart through Page Object methods, completes checkout, and returns the selected product name. Business-level assertions remain in the Spec.

- [ ] **Step 6: Add typed fixtures, Playwright configuration, and Spec**

The project config sets `testDir` to `specs`. The fixture exposes `sauceDemoCheckout`. The smoke Spec uses role `shopper`, reads `SAUCEDEMO_PRODUCT_NAME`, completes the order, and asserts the completion page text `Thank you for your order!`.

- [ ] **Step 7: Replace project scripts and example environment values**

Remove `auth:newbee`, `auth:newbee:chrome`, `seed:newbee`, `clean:newbee`, and `test:newbee:smoke`. Add:

```json
"auth:saucedemo": "cross-env PROJECT_CONFIG=projects/saucedemo/project.config.ts AUTH_ENABLED=true tsx framework/global.setup.ts",
"test:saucedemo": "cross-env PROJECT_CONFIG=projects/saucedemo/project.config.ts AUTH_ENABLED=true playwright test --config projects/saucedemo/playwright.config.ts",
"test:saucedemo:headed": "cross-env PROJECT_CONFIG=projects/saucedemo/project.config.ts AUTH_ENABLED=true PW_HEADED=1 playwright test --config projects/saucedemo/playwright.config.ts --headed"
```

Add commented SauceDemo variables to `.env.example`, using `https://www.saucedemo.com`, `standard_user`, and `change-me` as explicit non-secret sample values.

- [ ] **Step 8: Remove newbee-mall and verify locally testable behavior**

Delete `projects/newbee-mall`. Run:

```bash
pnpm run test:unit -- projects/saucedemo
pnpm run typecheck
rg -n "newbee|npm run|npx playwright" package.json .env.example projects tools
```

Expected: SauceDemo unit tests and type checking pass; the search returns no active references.

- [ ] **Step 9: Commit the reference-project replacement**

```bash
git add .env.example package.json projects tools/doctor.ts
git commit -m "feat: replace newbee reference with SauceDemo"
```

---

### Task 7: Publish Concise English and Chinese Guides

**Files:**
- Rewrite: `README.md`
- Create: `README_CN.md`
- Modify: `docs/framework-development-plan.md`
- Modify: `.gitignore`
- Delete: `package-lock.json`
- Add: `pnpm-lock.yaml`
- Add: `pnpm-workspace.yaml`
- Modify: `.github/workflows/e2e.yml`
- Modify: `package.json`

**Interfaces:**
- Produces: English canonical guide and structurally matching Chinese guide
- Integrates: existing pnpm migration into one coherent committed change

- [ ] **Step 1: Rewrite the English README**

Keep it under approximately 220 lines and use these exact top-level sections: Overview, Quick Start, Project Structure, Configuration, Writing Tests, Optional Capabilities, SauceDemo Reference, Commands. Link `README_CN.md` at the top.

- [ ] **Step 2: Write the matching Chinese README**

Use the same section order and command blocks. Link `README.md` at the top. Translate explanations while keeping filenames, command names, environment keys, and code unchanged.

- [ ] **Step 3: Mark the legacy development plan as historical**

Add a banner immediately below its title stating that it records the original newbee-mall-era design and that current usage is documented in the two READMEs. Do not mechanically rewrite its historical commands or architecture.

- [ ] **Step 4: Audit active guidance and language parity**

Run:

```bash
rg -n "npm install|npm ci|npm run|npx playwright|newbee" README.md README_CN.md package.json .github .env.example projects tools
rg -n "^## " README.md README_CN.md
```

Expected: the first search returns no active references; both READMEs expose the same eight-section structure.

- [ ] **Step 5: Validate the pnpm integration diff**

Confirm `packageManager` is `pnpm@11.5.2`, CI uses `pnpm/action-setup@v4`, `actions/setup-node` caches pnpm, installation uses `--frozen-lockfile`, `allowBuilds` permits only `esbuild`, and `.pnpm-store/` is ignored.

- [ ] **Step 6: Commit documentation and pnpm integration**

```bash
git add README.md README_CN.md docs/framework-development-plan.md .gitignore package.json pnpm-lock.yaml pnpm-workspace.yaml .github/workflows/e2e.yml package-lock.json
git commit -m "docs: simplify bilingual framework guides"
```

---

### Task 8: Full Verification and External Smoke Test

**Files:**
- No expected production changes

**Interfaces:**
- Verifies every acceptance criterion from the approved design

- [ ] **Step 1: Verify reproducible installation**

Run: `CI=true pnpm install --frozen-lockfile`

Expected: exit 0, lockfile unchanged, and only approved esbuild scripts execute.

- [ ] **Step 2: Run the complete local quality suite**

Run: `pnpm run check`

Expected: TypeScript exits 0 and all Vitest files pass.

- [ ] **Step 3: Run deterministic Playwright smoke coverage**

Run: `pnpm run test:example`

Expected: the local Chromium smoke test passes.

- [ ] **Step 4: Run SauceDemo when credentials and network are available**

Run: `pnpm run test:saucedemo`

Expected: the shopper completes checkout. If configuration or outbound access is unavailable, record the exact blocker and do not report this test as passing.

- [ ] **Step 5: Audit repository state**

Run:

```bash
git diff --check
git status --short
rg -n "projects/newbee-mall|auth:newbee|test:newbee|npm run|npx playwright" --glob '!docs/superpowers/**' --glob '!docs/framework-development-plan.md'
```

Expected: no whitespace errors, only intended changes remain, and no active legacy references are found.

- [ ] **Step 6: Review acceptance criteria and report evidence**

Confirm each of the five regression tests exists, `projects/saucedemo` is complete, default CI remains local, and both README variants match structurally. Report command exit codes and test counts without implying that an unexecuted external test passed.
