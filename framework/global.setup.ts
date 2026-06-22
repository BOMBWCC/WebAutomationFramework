import { chromium, type FullConfig } from '@playwright/test';

import { AuthManager } from './auth/manager';
import { loadConfig } from './config/load-config';
import { loadActiveProject } from './project/active-project';

export default async function globalSetup(fullConfig: FullConfig): Promise<void> {
  const config = loadConfig();
  const project = loadActiveProject();
  await project.setup?.(config, fullConfig);

  if (!config.auth.enabled) {
    return;
  }
  if (!project.roles || Object.keys(project.roles).length === 0) {
    throw new Error(`AUTH_ENABLED=true but project ${project.name} defines no roles`);
  }

  const browser = await chromium.launch({ headless: process.env.PW_HEADED !== '1' });
  try {
    const manager = new AuthManager({
      browser,
      environment: config.testEnv,
      roles: project.roles,
    });
    for (const [roleName, role] of Object.entries(project.roles)) {
      for (const account of role.accounts) {
        await manager.ensureState(roleName, account.id);
      }
    }
  } finally {
    await browser.close();
  }
}

if (require.main === module) {
  globalSetup({} as FullConfig).catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
