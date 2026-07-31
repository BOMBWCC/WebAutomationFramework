import type { Browser, BrowserContext, Page } from '@playwright/test';

export interface AuthAccount {
  id: string;
  username: string;
  password: string;
}

export interface AuthAdapter {
  authenticate(page: Page, account: AuthAccount): Promise<void>;
  isAuthenticated(context: BrowserContext, account: AuthAccount): Promise<boolean>;
}

export interface RoleConfig {
  adapter: AuthAdapter;
  accounts: AuthAccount[];
}

export interface AuthManagerOptions {
  browser: Browser;
  environment: string;
  roles: Record<string, RoleConfig>;
  authDir?: string;
  lockTimeoutMs?: number;
  staleLockMs?: number;
  heartbeatMs?: number;
}
