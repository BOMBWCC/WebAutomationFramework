import type { APIRequestContext } from '@playwright/test';

import { ApiClient } from '../api/api-client';
import type { FrameworkConfig } from '../config/types';
import type { DatabaseAdapter } from '../db/types';
import type { ProjectAdapter } from '../project/project.config';

export interface ApiContextFactory {
  request: {
    newContext(options?: { baseURL?: string }): Promise<APIRequestContext>;
  };
}

export async function initializeDatabase(
  config: FrameworkConfig,
  project: ProjectAdapter,
): Promise<DatabaseAdapter | undefined> {
  if (!config.db.enabled) {
    return undefined;
  }
  if (!project.createDatabase) {
    throw new Error(`Project ${project.name} does not provide a database adapter`);
  }
  const database = project.createDatabase(config);
  await database.connect();
  return database;
}

export async function initializeApi(
  config: FrameworkConfig,
  playwright: ApiContextFactory,
  headers: Record<string, string> = {},
): Promise<ApiClient | undefined> {
  if (!config.api.enabled) {
    return undefined;
  }
  const context = await playwright.request.newContext({ baseURL: config.api.baseUrl });
  return new ApiClient(context, config.api.baseUrl, headers);
}
