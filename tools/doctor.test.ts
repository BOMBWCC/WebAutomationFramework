import { describe, expect, it } from 'vitest';

import { runDoctor } from './doctor';

describe('runDoctor', () => {
  it('passes when configuration, browser, and URL are ready', async () => {
    const result = await runDoctor({
      cwd: '/missing',
      env: { BASE_URL: 'http://app.example' },
      browserExecutableExists: () => true,
      fetch: async () => ({ ok: true }),
    });

    expect(result.ok).toBe(true);
    expect(result.checks.every((check) => check.ok)).toBe(true);
  });

  it('returns all configuration failures without checking the URL', async () => {
    let fetched = false;
    const result = await runDoctor({
      cwd: '/missing',
      env: { BASE_URL: 'http://app.example', DB_ENABLED: 'true' },
      browserExecutableExists: () => true,
      fetch: async () => {
        fetched = true;
        return { ok: true };
      },
    });

    expect(result.ok).toBe(false);
    expect(result.checks[0].message).toMatch(/DB_HOST[\s\S]*DB_NAME/);
    expect(fetched).toBe(false);
  });

  it('reports a missing browser executable', async () => {
    const result = await runDoctor({
      cwd: '/missing',
      env: { BASE_URL: 'http://app.example' },
      browserExecutableExists: () => false,
      fetch: async () => ({ ok: true }),
    });

    expect(result.ok).toBe(false);
    expect(result.checks).toContainEqual(expect.objectContaining({ name: 'chromium', ok: false }));
  });

  it('fails when the target responds with an HTTP error', async () => {
    const result = await runDoctor({
      cwd: '/missing',
      env: { BASE_URL: 'http://app.example' },
      browserExecutableExists: () => true,
      fetch: async () => ({ ok: false, status: 503 }),
    });

    expect(result.ok).toBe(false);
    expect(result.checks).toContainEqual(
      expect.objectContaining({
        name: 'baseURL',
        ok: false,
        message: expect.stringContaining('503'),
      }),
    );
  });
});
