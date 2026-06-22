import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { loadConfig } from './load-config';

describe('loadConfig', () => {
  it('lets process values override the selected environment file', () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-config-'));
    fs.writeFileSync(path.join(cwd, '.env.test'), 'BASE_URL=http://file.example\n');

    const config = loadConfig({
      cwd,
      env: {
        TEST_ENV: 'test',
        BASE_URL: 'http://ci.example',
      },
    });

    expect(config.baseUrl).toBe('http://ci.example/');
  });

  it('does not require database values while DB is disabled', () => {
    const config = loadConfig({
      cwd: '/missing',
      env: {
        BASE_URL: 'http://app.example',
        DB_ENABLED: 'false',
      },
    });

    expect(config.db.enabled).toBe(false);
  });

  it('reports every required database value while DB is enabled', () => {
    expect(() =>
      loadConfig({
        cwd: '/missing',
        env: {
          BASE_URL: 'http://app.example',
          DB_ENABLED: 'true',
        },
      }),
    ).toThrow(/DB_HOST[\s\S]*DB_USER[\s\S]*DB_PASSWORD[\s\S]*DB_NAME/);
  });
});
