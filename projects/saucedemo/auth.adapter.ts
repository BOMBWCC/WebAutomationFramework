import type { BrowserContext, Page } from '@playwright/test';

import type { AuthAccount, AuthAdapter } from '../../framework/auth/types';
import { SauceDemoInventoryPage } from './pages/inventory.page';
import { SauceDemoLoginPage } from './pages/login.page';

export class SauceDemoAuthAdapter implements AuthAdapter {
  constructor(private readonly baseUrl: string) {}

  async authenticate(page: Page, account: AuthAccount): Promise<void> {
    const loginPage = new SauceDemoLoginPage(page);
    await loginPage.goto(this.baseUrl);
    await loginPage.login(account.username, account.password);
    await loginPage.expectLoginSuccess();
  }

  async isAuthenticated(context: BrowserContext): Promise<boolean> {
    const page = await context.newPage();
    try {
      const inventoryPage = new SauceDemoInventoryPage(page);
      await page.goto(new URL('/inventory.html', this.baseUrl).toString(), {
        waitUntil: 'domcontentloaded',
      });
      return /\/inventory\.html$/.test(page.url()) && (await inventoryPage.inventoryList.isVisible());
    } catch {
      return false;
    } finally {
      await page.close();
    }
  }
}
