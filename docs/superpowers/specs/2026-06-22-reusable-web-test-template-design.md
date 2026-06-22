# Reusable Web Test Template Design

## 1. Goal

Turn the existing Playwright test project into a reusable Web E2E template. After cloning the template, users should only need to configure the target environment and write page locators, business flows, and test cases.

`newbee-mall` remains a complete reference project, but no newbee-mall-specific URL, credential, SQL, page, data, or authentication behavior may live in the framework core.

## 2. Delivery Model

The first release is delivered as a repository template rather than an npm package or monorepo. A new project starts by copying or cloning the template and replacing the example project adapter.

The architecture uses a minimal core with optional registered capabilities. This preserves a small default dependency surface while allowing authentication, API, database, and test-data features to be enabled independently.

## 3. Architecture

```text
framework/
  api/                 # Optional API request foundation
  auth/                # Role and storage-state management
  config/              # Typed multi-environment configuration
  db/                  # Optional database contracts and adapters
  diagnostics/         # Logs, attachments, redaction, failure context
  fixtures/            # Composed Playwright fixtures
  lifecycle/           # Setup, teardown, and cleanup registration
projects/
  newbee-mall/         # Complete reference adapter
pages/                 # Project page objects written by users
flows/                 # Project business flows written by users
tests/                 # Project test cases written by users
tools/generators/      # Page, flow, and spec skeleton generators
```

The framework core owns reusable runtime behavior. Project adapters own application-specific authentication, repositories, API clients, lifecycle hooks, and data preparation. Page objects expose application operations, flows compose business journeys, and specs state scenarios and assertions.

## 4. Configuration

The runtime loads `.env.<environment>` according to `TEST_ENV`, supporting at least `dev`, `test`, and `staging`. Configuration precedence is:

1. Process and CI environment variables.
2. The selected environment file.
3. Framework defaults.

Only `BASE_URL` is required by the core. Optional capabilities are controlled by explicit flags such as `AUTH_ENABLED`, `API_ENABLED`, and `DB_ENABLED`. When a capability is disabled, its variables are neither read nor validated.

A typed schema validates the complete active configuration before the test run and reports every missing or invalid field together. Business code consumes the validated configuration object and does not read `process.env` directly.

The repository includes `.env.example`. Real environment files, credentials, authentication states, reports, traces, videos, and screenshots are ignored by Git.

The `doctor` command checks the Node runtime, installed Playwright browser, selected configuration, reachable base URL, writable artifact directories, and enabled optional dependencies. Failures must explain the corrective action.

## 5. Fixtures and Authentication

All tests import `test` and `expect` from the framework fixture entry point. The base fixture exposes:

- Playwright page and browser context.
- Validated environment and project configuration.
- A page authenticated for the selected role when authentication is enabled.
- Optional API and database clients when enabled.
- Per-test diagnostics and attachment support.
- A cleanup registry for resources created by the test.

Projects declare named roles and bind each role to an authentication adapter. Tests select a role through `test.use({ role: 'buyer' })`; they do not manage storage-state paths directly.

The first release includes a username/password adapter contract and supports multiple roles and accounts. Storage-state files are isolated by environment, role, and account identity. Authentication adapters may validate and refresh stale state.

The authentication contract remains extensible for CAPTCHA-assisted login, SSO, OAuth, and SMS login. These mechanisms are future adapters and do not require changes to test cases or the base fixture contract.

## 6. Optional API Module

The API module is based on Playwright `APIRequestContext`. It provides base URL resolution, shared headers, authentication injection, request/response logging, redaction, and basic response assertions.

Business endpoints remain in project-owned API client classes. Specs and flows do not scatter raw HTTP request details.

When API support is disabled, no API-specific environment values are required and no API context is initialized.

## 7. Optional Database Module

The database module defines a generic adapter lifecycle and query/execute contract. The first release includes a MySQL adapter based on the project's current `mysql2` implementation.

Project-owned repositories contain SQL and expose business-oriented methods. Specs do not contain raw SQL.

Database mutation protections are mandatory. Production environments reject update, delete, truncate, and drop operations. Cleanup operations must identify automation-owned records and must not delete unrelated data.

When database support is disabled, no driver connection is created and no database variables are required.

## 8. Lifecycle and Test Data

Projects can register global setup and teardown hooks without replacing framework bootstrapping. Worker-scoped initialization is supported for resources that should be reused safely within one worker.

Each test receives a cleanup registry. A test registers cleanup immediately after creating a resource. Cleanup actions run in reverse registration order. Cleanup errors are aggregated and attached to the report; if the test already failed, cleanup errors do not hide the original failure.

Projects may implement idempotent API or database seeding, readiness checks, and cleanup hooks. The framework does not prescribe application-specific test records.

## 9. Diagnostics and Reporting

The default Playwright configuration retains screenshots, videos, and traces for failed tests. Framework diagnostics additionally capture:

- Browser console errors.
- Unhandled page errors.
- Failed network requests and bounded response summaries where available.
- Current URL, selected environment, role, and structured test steps.

Diagnostics are attached to Playwright reports. Secret values, passwords, authorization headers, tokens, cookies, and configured sensitive keys are redacted before writing output.

The template produces platform-neutral process exit codes, HTML reports, JUnit XML, and predictable artifact directories. Jenkins, GitLab CI, GitHub Actions, and other CI systems can invoke the same npm commands. One example CI pipeline documents installation, validation, authentication, execution, and artifact collection.

## 10. Developer Commands

The template exposes these stable commands:

```bash
npm run doctor
npm run auth
npm run clean
npm run test:smoke
npm run test:regression
npm run test:headed
npm run test:debug
npm run report
npm run generate:page -- Login
npm run generate:flow -- Checkout
npm run generate:spec -- checkout
```

Generators create typed, convention-compliant skeletons with the required imports. They do not guess selectors or business behavior. Existing files are never overwritten unless a future explicit force option is deliberately added.

The template documentation defines locator priorities, waiting rules, tags, naming, fixture usage, and Page/Flow/Spec boundaries. Fixed sleeps are prohibited in committed tests. Accessible role, label, and stable test-id locators are preferred.

## 11. Verification Strategy

Framework behavior is verified independently from the reference application:

- Configuration precedence, validation, and disabled-module behavior.
- Role/account storage-state isolation and stale-state handling.
- Conditional fixture initialization and deterministic resource disposal.
- Reverse-order cleanup and cleanup error aggregation.
- Diagnostic redaction and bounded network output.
- Generator naming, output paths, and overwrite protection.
- `doctor` success and actionable failure output.
- A minimal local example that runs without newbee-mall or MySQL.

The newbee-mall smoke scenario remains an integration example for page objects, flows, repositories, authentication, API/database options, and multiple roles. Its environment dependencies do not gate framework unit tests.

## 12. Migration

Migration preserves the existing working smoke scenario while separating ownership:

1. Introduce framework contracts and tests around reusable behavior.
2. Move environment loading, fixture composition, diagnostics, authentication-state naming, and lifecycle behavior into `framework/`.
3. Move newbee-mall pages, flows, repositories, data, credentials, and authentication adapters into `projects/newbee-mall/`.
4. Add the minimal dependency-free example and generator tooling.
5. Update documentation and CI examples.
6. Run framework tests, type checking, the minimal example, and the newbee-mall smoke test when its external services are available.

At completion, cloning the repository and configuring only `BASE_URL` must be sufficient to run the minimal example. Enabling an optional capability requires only that capability's configuration and project adapter.

## 13. Non-Goals for the First Release

- Publishing framework packages to npm.
- A monorepo package split.
- Automatic locator recording or generated business logic.
- Built-in CAPTCHA solving, SSO, OAuth, or SMS provider implementations.
- Database drivers other than MySQL.
- Platform-specific CI coupling.
- Allure as a required reporter.

