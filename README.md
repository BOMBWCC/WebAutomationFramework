# Playwright Web E2E Template

[中文文档](README_CN.md)

## Overview

A reusable Playwright and TypeScript template for end-to-end web testing. The framework keeps browser automation, authentication, API access, database access, cleanup, and failure diagnostics behind typed fixtures so project tests stay focused on business behavior.

The repository includes two examples:

- `examples/minimal`: a local, dependency-free smoke target used by CI.
- `projects/saucedemo`: a complete public-site reference with authentication and checkout.

## Quick Start

Requirements: Node.js 22.13 or newer, pnpm 11.5.2, and Chromium.

```bash
pnpm install
pnpm exec playwright install chromium
cp .env.example .env.test
pnpm run check
pnpm run test:example
```

`test:example` starts the bundled local server. It does not require credentials, a database, or external network access.

## Project Structure

```text
framework/            reusable framework code and fixtures
pages/                page objects for the default project
flows/                cross-page business workflows
tests/                default project specifications
projects/saucedemo/   complete authenticated reference project
examples/minimal/     deterministic local smoke application
tools/                environment doctor and code generators
auth/                 generated browser storage states
```

Keep selectors and single-page actions in Page Objects, cross-page orchestration in Flows, and business assertions in Specs.

## Configuration

Copy `.env.example` to `.env.test`. The framework selects `.env.dev`, `.env.test`, or `.env.staging` through `TEST_ENV`. Process and CI variables override file values.

Minimal configuration:

```env
TEST_ENV=test
APP_ENV=test
BASE_URL=https://test.example.com
AUTH_ENABLED=false
API_ENABLED=false
DB_ENABLED=false
```

Check the environment before running a real project:

```bash
TEST_ENV=test pnpm run doctor
```

## Writing Tests

Generate starter files without overwriting existing code:

```bash
pnpm run generate:page -- Login
pnpm run generate:flow -- Checkout
pnpm run generate:spec -- checkout
```

Specs must import `test` and `expect` from `framework/fixtures/test` or a project-specific fixture:

```ts
import { test, expect } from '../framework/fixtures/test';

test('shows the dashboard', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
});
```

Prefer `getByRole`, `getByLabel`, `getByTestId`, and stable attributes. Do not use fixed sleeps or place selectors and SQL directly in Specs.

## Optional Capabilities

Enable only what a project needs:

- Authentication: set `AUTH_ENABLED=true` and declare roles through a project adapter.
- API: set `API_ENABLED=true` and optionally provide `API_BASE_URL`.
- MySQL: set `DB_ENABLED=true` and provide `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME`.
- Cleanup: register created records with the `cleanup` fixture; actions run in reverse order.
- Diagnostics: failed tests retain screenshots, video, traces, console errors, page errors, and failed requests with credential redaction.

Use a database account with the minimum required permissions. The production SQL guard is defense in depth and is not a substitute for a read-only account.

## SauceDemo Reference

SauceDemo is excluded from default CI because it depends on an external website. Add these values to `.env.test`:

```env
BASE_URL=https://www.saucedemo.com
SAUCEDEMO_BASE_URL=https://www.saucedemo.com
SAUCEDEMO_USERNAME=standard_user
SAUCEDEMO_PASSWORD=<your-demo-password>
SAUCEDEMO_PRODUCT_NAME=Sauce Labs Backpack
```

Run the authenticated checkout journey:

```bash
pnpm run auth:saucedemo
pnpm run test:saucedemo
pnpm run test:saucedemo:headed
```

The reference project demonstrates configuration, a role-based authentication adapter, cached storage state, typed fixtures, Page Objects, a checkout Flow, and a business-level Spec.

## Commands

```bash
pnpm run check                    # type checking and unit tests
pnpm run typecheck                # TypeScript only
pnpm run test:unit                # Vitest suite
pnpm run doctor                   # configuration, browser, and URL checks
pnpm run test:example             # deterministic local Playwright smoke test
pnpm test                         # default project Playwright tests
pnpm run test:smoke               # tests tagged @smoke
pnpm run test:regression          # tests tagged @regression
pnpm run test:headed              # headed browser run
pnpm run test:debug               # Playwright Inspector
pnpm run report                   # open the HTML report
```
