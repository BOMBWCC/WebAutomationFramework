import fs from 'node:fs/promises';
import path from 'node:path';

import { storageStatePath } from './storage-state';
import type { AuthAccount, AuthManagerOptions, RoleConfig } from './types';

export class AuthManager {
  constructor(private readonly options: AuthManagerOptions) {}

  async ensureState(roleName: string, accountId?: string): Promise<string> {
    const role = this.resolveRole(roleName);
    const account = this.resolveAccount(roleName, role, accountId);
    const statePath = storageStatePath(
      this.options.environment,
      roleName,
      account.id,
      this.options.authDir,
    );

    if (await this.isCachedStateValid(statePath, role, account)) {
      return statePath;
    }

    await fs.mkdir(path.dirname(statePath), { recursive: true });
    const context = await this.options.browser.newContext();
    try {
      const page = await context.newPage();
      await role.adapter.authenticate(page, account);
      await context.storageState({ path: statePath });
      return statePath;
    } finally {
      await context.close();
    }
  }

  private resolveRole(roleName: string): RoleConfig {
    const role = this.options.roles[roleName];
    if (!role) {
      throw new Error(`Unknown authentication role: ${roleName}`);
    }
    return role;
  }

  private resolveAccount(roleName: string, role: RoleConfig, accountId?: string): AuthAccount {
    const account = accountId
      ? role.accounts.find(({ id }) => id === accountId)
      : role.accounts[0];
    if (!account) {
      throw new Error(`Unknown account for role ${roleName}: ${accountId ?? '(default)'}`);
    }
    return account;
  }

  private async isCachedStateValid(
    statePath: string,
    role: RoleConfig,
    account: AuthAccount,
  ): Promise<boolean> {
    try {
      await fs.access(statePath);
    } catch {
      return false;
    }

    const context = await this.options.browser.newContext({ storageState: statePath });
    try {
      if (await role.adapter.isAuthenticated(context, account)) {
        return true;
      }
    } finally {
      await context.close();
    }

    await fs.rm(statePath, { force: true });
    return false;
  }
}
