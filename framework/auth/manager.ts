import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import type { FileHandle } from 'node:fs/promises';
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
    return this.withStateLock(`${statePath}.lock`, async () => {
      if (await this.isCachedStateValid(statePath, role, account)) {
        return statePath;
      }

      const tempPath = `${statePath}.${process.pid}.${Date.now()}.tmp`;
      const context = await this.options.browser.newContext();
      try {
        const page = await context.newPage();
        await role.adapter.authenticate(page, account);
        await context.storageState({ path: tempPath });
        await fs.rename(tempPath, statePath);
      } finally {
        await context.close();
        await fs.rm(tempPath, { force: true });
      }

      return statePath;
    });
  }

  private async withStateLock<T>(lockPath: string, action: () => Promise<T>): Promise<T> {
    const startedAt = Date.now();
    const owner = randomUUID();
    let handle: FileHandle | undefined;

    while (!handle) {
      try {
        handle = await fs.open(lockPath, 'wx');
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code;
        if (code !== 'EEXIST') {
          throw error;
        }

        if (await this.removeStaleLock(lockPath)) {
          continue;
        }

        if (Date.now() - startedAt > (this.options.lockTimeoutMs ?? 60_000)) {
          throw new Error(`Timed out waiting for authentication state lock: ${lockPath}`);
        }
        await this.sleep(250);
      }
    }

    await handle.writeFile(
      JSON.stringify({ owner, pid: process.pid, createdAt: new Date().toISOString() }),
    );
    const staleLockMs = this.options.staleLockMs ?? 120_000;
    const heartbeatMs = Math.min(this.options.heartbeatMs ?? 30_000, staleLockMs - 1);
    const heartbeat = setInterval(() => {
      const now = new Date();
      void fs.utimes(lockPath, now, now).catch(() => undefined);
    }, Math.max(1, heartbeatMs));
    heartbeat.unref();

    try {
      return await action();
    } finally {
      clearInterval(heartbeat);
      await handle.close();
      await this.removeOwnedLock(lockPath, owner);
    }
  }

  private async removeOwnedLock(lockPath: string, owner: string): Promise<void> {
    try {
      const contents = JSON.parse(await fs.readFile(lockPath, 'utf8')) as { owner?: unknown };
      if (contents.owner === owner) {
        await fs.rm(lockPath, { force: true });
      }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw error;
      }
    }
  }

  private async removeStaleLock(lockPath: string): Promise<boolean> {
    try {
      const stat = await fs.stat(lockPath);
      if (Date.now() - stat.mtimeMs <= (this.options.staleLockMs ?? 120_000)) {
        return false;
      }
      await fs.rm(lockPath, { force: true });
      return true;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return true;
      }
      throw error;
    }
  }

  private async sleep(ms: number): Promise<void> {
    await new Promise((resolve) => {
      setTimeout(resolve, ms);
    });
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
