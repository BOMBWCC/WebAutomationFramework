import fs from 'node:fs';
import path from 'node:path';

import dotenv from 'dotenv';

export interface SauceDemoEnvironment {
  baseUrl: string;
  username: string;
  password: string;
  productName: string;
}

const requiredKeys = [
  'SAUCEDEMO_BASE_URL',
  'SAUCEDEMO_USERNAME',
  'SAUCEDEMO_PASSWORD',
] as const;

export function loadSauceDemoEnvironment(
  source: NodeJS.ProcessEnv = process.env,
  cwd = process.cwd(),
): SauceDemoEnvironment {
  const envPath = path.join(cwd, `.env.${source.TEST_ENV ?? 'test'}`);
  const fileValues = fs.existsSync(envPath) ? dotenv.parse(fs.readFileSync(envPath)) : {};
  const values = { ...fileValues, ...source };
  const missing = requiredKeys.filter((key) => !values[key]);
  if (missing.length > 0) {
    throw new Error(`Missing SauceDemo configuration: ${missing.join(', ')}`);
  }

  return {
    baseUrl: new URL(values.SAUCEDEMO_BASE_URL!).toString(),
    username: values.SAUCEDEMO_USERNAME!,
    password: values.SAUCEDEMO_PASSWORD!,
    productName: values.SAUCEDEMO_PRODUCT_NAME || 'Sauce Labs Backpack',
  };
}
