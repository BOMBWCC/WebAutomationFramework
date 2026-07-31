import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { loadSauceDemoEnvironment } from './config';

describe('loadSauceDemoEnvironment', () => {
  it('loads environment values and applies the default product', () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'saucedemo-config-'));
    fs.writeFileSync(
      path.join(cwd, '.env.test'),
      [
        'SAUCEDEMO_BASE_URL=https://www.saucedemo.com',
        'SAUCEDEMO_USERNAME=file-user',
        'SAUCEDEMO_PASSWORD=file-password',
      ].join('\n'),
    );

    expect(loadSauceDemoEnvironment({ TEST_ENV: 'test' }, cwd)).toEqual({
      baseUrl: 'https://www.saucedemo.com/',
      username: 'file-user',
      password: 'file-password',
      productName: 'Sauce Labs Backpack',
    });
  });

  it('lets process values override the environment file', () => {
    const environment = loadSauceDemoEnvironment(
      {
        SAUCEDEMO_BASE_URL: 'https://override.example',
        SAUCEDEMO_USERNAME: 'process-user',
        SAUCEDEMO_PASSWORD: 'process-password',
        SAUCEDEMO_PRODUCT_NAME: 'Sauce Labs Bike Light',
      },
      '/missing',
    );

    expect(environment).toEqual({
      baseUrl: 'https://override.example/',
      username: 'process-user',
      password: 'process-password',
      productName: 'Sauce Labs Bike Light',
    });
  });

  it('reports every missing required value without printing secrets', () => {
    expect(() => loadSauceDemoEnvironment({}, '/missing')).toThrow(
      /SAUCEDEMO_BASE_URL[\s\S]*SAUCEDEMO_USERNAME[\s\S]*SAUCEDEMO_PASSWORD/,
    );
  });
});
