import fs from 'node:fs';
import path from 'node:path';

import dotenv from 'dotenv';
import { ZodError } from 'zod';

import { rawConfigSchema } from './schema';
import type { FrameworkConfig } from './types';

export interface LoadConfigOptions {
  cwd?: string;
  env?: NodeJS.ProcessEnv;
}

export function loadConfig(options: LoadConfigOptions = {}): FrameworkConfig {
  const cwd = options.cwd ?? process.cwd();
  const source = options.env ?? process.env;
  const testEnv = source.TEST_ENV ?? 'test';
  const envPath = path.join(cwd, `.env.${testEnv}`);
  const fileValues = fs.existsSync(envPath) ? dotenv.parse(fs.readFileSync(envPath)) : {};

  try {
    const parsed = rawConfigSchema.parse({ ...fileValues, ...source });
    return {
      testEnv: parsed.TEST_ENV,
      appEnv: parsed.APP_ENV,
      baseUrl: parsed.BASE_URL,
      auth: { enabled: parsed.AUTH_ENABLED },
      api: {
        enabled: parsed.API_ENABLED,
        baseUrl: parsed.API_BASE_URL ? new URL(parsed.API_BASE_URL).toString() : parsed.BASE_URL,
      },
      db: {
        enabled: parsed.DB_ENABLED,
        host: parsed.DB_HOST,
        port: parsed.DB_PORT,
        user: parsed.DB_USER,
        password: parsed.DB_PASSWORD,
        database: parsed.DB_NAME,
      },
    };
  } catch (error) {
    if (!(error instanceof ZodError)) {
      throw error;
    }

    const details = error.issues
      .map((issue) => `${issue.path.join('.') || 'CONFIG'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid test configuration:\n${details}`, { cause: error });
  }
}
