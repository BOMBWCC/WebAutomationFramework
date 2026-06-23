import { defineConfig, devices, type PlaywrightTestConfig } from '@playwright/test';

import { loadConfig } from './framework/config/load-config';

export function createPlaywrightConfig(overrides: PlaywrightTestConfig = {}): PlaywrightTestConfig {
  const isHeaded = process.env.PW_HEADED === '1';
  const useChromeChannel = process.env.PW_CHROME === '1';
  const config = loadConfig();

  const baseConfig: PlaywrightTestConfig = {
    globalSetup: require.resolve('./framework/global.setup'),
    globalTeardown: require.resolve('./framework/global.teardown'),
    testDir: './tests',
    timeout: 30 * 1000,
    expect: {
      timeout: 10 * 1000,
    },
    fullyParallel: false,
    retries: process.env.CI ? 1 : 0,
    workers: process.env.CI ? 1 : undefined,
    reporter: [
      ['list'],
      ['html', { open: 'never' }],
      ['junit', { outputFile: 'test-results/junit.xml' }],
    ],
    grepInvert: process.env.PW_GREP_INVERT ? new RegExp(process.env.PW_GREP_INVERT) : undefined,
    grep: process.env.PW_GREP ? new RegExp(process.env.PW_GREP) : undefined,
    use: {
      baseURL: config.baseUrl,
      trace: 'retain-on-failure',
      screenshot: 'only-on-failure',
      video: 'retain-on-failure',
      actionTimeout: 10 * 1000,
      navigationTimeout: 30 * 1000,
      headless: !isHeaded,
      channel: useChromeChannel ? 'chrome' : undefined,
    },
    projects: [
      {
        name: 'chromium',
        use: {
          ...devices['Desktop Chrome'],
        },
      },
    ],
  };

  return defineConfig({
    ...baseConfig,
    ...overrides,
    expect: {
      ...baseConfig.expect,
      ...overrides.expect,
    },
    use: {
      ...baseConfig.use,
      ...overrides.use,
    },
    reporter: overrides.reporter ?? baseConfig.reporter,
    projects: overrides.projects ?? baseConfig.projects,
  });
}
