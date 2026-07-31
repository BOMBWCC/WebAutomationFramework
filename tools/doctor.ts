import fs from 'node:fs';

import { chromium } from '@playwright/test';

import { loadConfig } from '../framework/config/load-config';

export interface DoctorCheck {
  name: string;
  ok: boolean;
  message: string;
}

export interface DoctorResult {
  ok: boolean;
  checks: DoctorCheck[];
}

export interface DoctorDependencies {
  cwd?: string;
  env?: NodeJS.ProcessEnv;
  browserExecutableExists?: () => boolean;
  fetch?: (url: string) => Promise<{ ok: boolean; status?: number }>;
}

export async function runDoctor(dependencies: DoctorDependencies = {}): Promise<DoctorResult> {
  const checks: DoctorCheck[] = [];
  let config;
  try {
    config = loadConfig({ cwd: dependencies.cwd, env: dependencies.env });
    checks.push({ name: 'configuration', ok: true, message: `TEST_ENV=${config.testEnv}` });
  } catch (error) {
    checks.push({
      name: 'configuration',
      ok: false,
      message: error instanceof Error ? error.message : String(error),
    });
    return { ok: false, checks };
  }

  const browserExists =
    dependencies.browserExecutableExists ?? (() => fs.existsSync(chromium.executablePath()));
  checks.push({
    name: 'chromium',
    ok: browserExists(),
    message: browserExists()
      ? chromium.executablePath()
      : 'Chromium is missing; run pnpm exec playwright install chromium',
  });

  const fetchUrl = dependencies.fetch ?? globalThis.fetch;
  try {
    const response = await fetchUrl(config.baseUrl);
    checks.push({
      name: 'baseURL',
      ok: response.ok,
      message: response.ok
        ? `${config.baseUrl} reachable${response.status ? ` (HTTP ${response.status})` : ''}`
        : `${config.baseUrl} returned HTTP ${response.status ?? 'error'}`,
    });
  } catch (error) {
    checks.push({
      name: 'baseURL',
      ok: false,
      message: `${config.baseUrl} unreachable: ${error instanceof Error ? error.message : String(error)}`,
    });
  }

  return { ok: checks.every((check) => check.ok), checks };
}

if (require.main === module) {
  runDoctor()
    .then((result) => {
      for (const check of result.checks) {
        console.log(`${check.ok ? 'PASS' : 'FAIL'} ${check.name}: ${check.message}`);
      }
      if (!result.ok) {
        process.exitCode = 1;
      }
    })
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
}
