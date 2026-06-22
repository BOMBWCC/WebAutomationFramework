import { test as base, expect } from '@playwright/test';

import { ApiClient } from '../api/api-client';
import { AuthManager } from '../auth/manager';
import { loadConfig } from '../config/load-config';
import type { FrameworkConfig } from '../config/types';
import type { DatabaseAdapter } from '../db/types';
import { DiagnosticsCollector } from '../diagnostics/collector';
import { CleanupRegistry } from '../lifecycle/cleanup-registry';
import { loadActiveProject } from '../project/active-project';
import type { ProjectAdapter } from '../project/project.config';
import { shouldRethrowCleanupFailure } from './cleanup-policy';
import { initializeApi, initializeDatabase } from './optional-resources';

interface TestFixtures {
  role?: string;
  accountId?: string;
  cleanup: CleanupRegistry;
  api?: ApiClient;
  diagnostics: DiagnosticsCollector;
}

interface WorkerFixtures {
  config: FrameworkConfig;
  project: ProjectAdapter;
  db?: DatabaseAdapter;
}

export const test = base.extend<TestFixtures, WorkerFixtures>({
  role: [undefined, { option: true }],
  accountId: [undefined, { option: true }],

  config: [
    async ({}, use) => {
      await use(loadConfig());
    },
    { scope: 'worker' },
  ],

  project: [
    async ({}, use) => {
      await use(loadActiveProject());
    },
    { scope: 'worker' },
  ],

  storageState: async ({ browser, config, project, role, accountId }, use) => {
    if (!config.auth.enabled) {
      await use(undefined);
      return;
    }

    const roles = project.roles ?? {};
    const selectedRole = role ?? Object.keys(roles)[0];
    if (!selectedRole) {
      throw new Error(`AUTH_ENABLED=true but project ${project.name} defines no roles`);
    }
    const manager = new AuthManager({ browser, environment: config.testEnv, roles });
    await use(await manager.ensureState(selectedRole, accountId));
  },

  db: [
    async ({ config, project }, use) => {
      const database = await initializeDatabase(config, project);
      try {
        await use(database);
      } finally {
        await database?.close();
      }
    },
    { scope: 'worker' },
  ],

  api: async ({ config, playwright, project }, use) => {
    const api = await initializeApi(config, playwright, project.apiHeaders);
    try {
      await use(api);
    } finally {
      await api?.dispose();
    }
  },

  cleanup: async ({}, use, testInfo) => {
    const cleanup = new CleanupRegistry();
    try {
      await use(cleanup);
    } finally {
      try {
        await cleanup.run();
      } catch (error) {
        await testInfo.attach('cleanup-errors.txt', {
          body: Buffer.from(error instanceof Error ? error.stack ?? error.message : String(error)),
          contentType: 'text/plain',
        });
        if (shouldRethrowCleanupFailure(testInfo.status, testInfo.expectedStatus)) {
          throw error;
        }
      }
    }
  },

  diagnostics: async ({ page, project }, use, testInfo) => {
    const diagnostics = DiagnosticsCollector.attach(page, testInfo, project.sensitiveKeys);
    try {
      await use(diagnostics);
    } finally {
      await diagnostics.dispose();
    }
  },
});

export { expect };
