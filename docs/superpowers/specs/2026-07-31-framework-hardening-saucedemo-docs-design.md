# Framework Hardening, SauceDemo Reference, and Documentation Design

## Objective

Improve the Playwright framework by fixing the five confirmed review findings, replacing the database-heavy newbee-mall reference project with a broadly recognizable SauceDemo journey, and making the public documentation concise and bilingual.

## Scope

This change will:

- Fix API base-path resolution.
- Extend diagnostic redaction to sensitive values embedded in strings and URLs.
- Make authentication-state locking safe for slow and concurrent logins.
- Prevent storage-state filename collisions.
- Make the doctor command fail on HTTP error responses.
- Replace stale npm and npx guidance with pnpm commands.
- Remove `projects/newbee-mall` and its project-specific package scripts.
- Add `projects/saucedemo` as the complete public-site reference project.
- Keep `examples/minimal` as the deterministic, offline-friendly CI smoke target.
- Replace `README.md` with concise English documentation and add a matching `README_CN.md`.

This change will not add a database example, run SauceDemo in the default CI workflow, or rewrite historical Superpowers specification and implementation-plan records. Active documentation that retains legacy references will be marked as historical.

## Architecture

The framework remains divided into a reusable core, a deterministic local example, and an optional real-site reference project.

```text
framework/                  reusable configuration, fixtures, auth, API, diagnostics
examples/minimal/           local server used by default CI smoke tests
projects/saucedemo/         real-site reference implementation
pages/, flows/, tests/      minimal default project example
README.md                   concise English guide
README_CN.md                concise Chinese guide
```

The default CI workflow continues to run `pnpm run check` and `pnpm run test:example`. SauceDemo is executed explicitly with `pnpm run test:saucedemo` so third-party availability, bot controls, and network policy cannot make the framework's own CI nondeterministic.

## Confirmed Defect Fixes

### API URL resolution

`ApiClient` will treat its base URL as a directory. Construction will normalize the base URL to end in `/`; request paths will be treated as relative to that directory even when callers pass a leading `/`. For example, base URL `https://host/api/v1` and request path `/users` will resolve to `https://host/api/v1/users`.

Tests will cover root bases, nested bases with and without trailing slashes, leading-slash request paths, and header merging.

### Diagnostic redaction

Object-key redaction remains in place. String values will additionally redact:

- Sensitive query parameters such as `token`, `access_token`, `password`, `authorization`, `cookie`, and project-defined keys.
- Bearer tokens.
- Common credential assignments written as `key=value` or `key: value`.

Redaction will preserve useful surrounding diagnostic text. Tests will cover page URLs, console-like strings, nested objects, project-defined keys, and circular structures.

### Authentication lock ownership

Each lock file will contain a unique owner token. While authentication runs, the owner will refresh the lock modification time on a bounded interval shorter than the stale threshold. Cleanup will remove a lock only when its token still matches the current owner. This prevents a slow manual login from being treated as abandoned and prevents an older owner from deleting a successor's lock.

The heartbeat timer will always be stopped in cleanup. Tests will use injectable timing values so stale-lock, heartbeat, and ownership behavior can be verified without multi-minute waits.

### Storage-state filename isolation

Each path segment will contain a readable ASCII slug when available plus a deterministic short SHA-256 suffix derived from the original value. Empty and non-ASCII values remain valid because the hash guarantees a non-empty segment. Distinct original values such as `a@b`, `a-b`, and Chinese account names will not collide.

Existing cached paths are intentionally invalidated; authentication state is disposable cache and will be regenerated on first use.

### Doctor HTTP status handling

The doctor command will mark the base URL check as successful only when `response.ok` is true. HTTP failures will include the returned status in the message and make the command exit unsuccessfully. Network failures remain separately reported.

## SauceDemo Reference Project

`projects/saucedemo` will contain:

- `config.ts`: validates `SAUCEDEMO_BASE_URL`, `SAUCEDEMO_USERNAME`, and `SAUCEDEMO_PASSWORD` from the selected environment file and process environment.
- `auth.adapter.ts`: authenticates through the login page and validates cached state by opening the inventory route.
- `project.config.ts`: declares the `shopper` role and its account.
- `fixtures/test.ts`: exposes a typed checkout flow.
- Page objects for login, inventory, cart, checkout information, checkout overview, and completion.
- `flows/checkout.flow.ts`: performs the cross-page purchase journey without business assertions.
- `specs/checkout.spec.ts`: expresses the scenario and verifies the selected item and successful completion.
- Focused unit tests for environment and project configuration where behavior can be tested without network access.

The reference flow uses stable SauceDemo attributes such as `data-test` selectors. Default checkout data will be non-sensitive sample data. The test will use a configurable product name with a stable default.

Package scripts will include authentication and test commands for SauceDemo. All newbee-mall scripts and files will be removed. Database support remains in the reusable framework because it is an advertised optional capability, but no project-specific database example remains.

## Documentation

`README.md` will be the canonical concise English guide. `README_CN.md` will mirror the same structure in Chinese:

1. What the template provides.
2. Requirements and quick start with pnpm.
3. Core directory structure.
4. Minimal project configuration.
5. Page, Flow, and Spec conventions.
6. Optional authentication, API, database, cleanup, and diagnostics capabilities.
7. SauceDemo reference setup and commands.
8. Common commands.

The two files will link to each other at the top. Commands and environment-variable names will be identical across languages. Long implementation history, exhaustive rationale, and obsolete newbee-mall instructions will not appear in either README.

`docs/framework-development-plan.md` will receive a clear historical-document banner rather than a content rewrite. Files under `docs/superpowers/specs` and `docs/superpowers/plans` remain immutable historical records.

## Testing Strategy

Every behavior change follows red-green-refactor:

- Add a regression test that fails for the confirmed defect.
- Run the smallest relevant test file and confirm the expected failure.
- Implement the minimum correction.
- Re-run the focused test until green.
- Run the full unit and type-check suite after each coherent group.

Final verification will run:

```bash
pnpm install --frozen-lockfile
pnpm run check
pnpm run test:example
```

The SauceDemo E2E will be run when valid credentials and outbound network access are available. If external access is unavailable, local unit tests will still verify its configuration, project adapter, and generated Playwright configuration, and the limitation will be reported explicitly rather than represented as a pass.

## Error Handling and Security

- Configuration errors list every missing SauceDemo variable without printing secret values.
- Authentication errors identify the role and account ID but never include passwords.
- Diagnostic attachments redact sensitive keys and credential-like string values before writing artifacts.
- Authentication locks are atomically created and owner-checked before deletion.
- Production database safety continues to require a read-only database account; the SQL guard remains defense in depth, not the primary authorization boundary.

## Acceptance Criteria

- All five review findings have regression tests and corrected implementations.
- pnpm is the only package manager named by active runtime guidance and public documentation.
- `projects/newbee-mall` and its package scripts no longer exist.
- `projects/saucedemo` demonstrates authentication and a complete checkout flow.
- Default CI remains independent of external websites.
- English and Chinese READMEs are concise, structurally aligned, and command-consistent.
- Frozen dependency installation, type checking, unit tests, and the minimal Playwright E2E pass.
