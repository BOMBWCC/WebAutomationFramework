import fs from 'node:fs';
import path from 'node:path';

import dotenv from 'dotenv';

export interface NewbeeMallEnvironment {
  mallBaseUrl: string;
  adminBaseUrl: string;
  mallUsername: string;
  mallPassword: string;
  adminUsername: string;
  adminPassword: string;
}

const keys = [
  'MALL_BASE_URL',
  'ADMIN_BASE_URL',
  'MALL_USERNAME',
  'MALL_PASSWORD',
  'ADMIN_USERNAME',
  'ADMIN_PASSWORD',
] as const;

export function loadNewbeeMallEnvironment(
  source: NodeJS.ProcessEnv = process.env,
  cwd = process.cwd(),
): NewbeeMallEnvironment {
  const envPath = path.join(cwd, `.env.${source.TEST_ENV ?? 'test'}`);
  const fileValues = fs.existsSync(envPath) ? dotenv.parse(fs.readFileSync(envPath)) : {};
  const values = { ...fileValues, ...source };
  const missing = keys.filter((key) => !values[key]);
  if (missing.length > 0) {
    throw new Error(`Missing newbee-mall configuration: ${missing.join(', ')}`);
  }
  return {
    mallBaseUrl: new URL(values.MALL_BASE_URL!).toString(),
    adminBaseUrl: new URL(values.ADMIN_BASE_URL!).toString(),
    mallUsername: values.MALL_USERNAME!,
    mallPassword: values.MALL_PASSWORD!,
    adminUsername: values.ADMIN_USERNAME!,
    adminPassword: values.ADMIN_PASSWORD!,
  };
}
