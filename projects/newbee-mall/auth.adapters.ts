import type { BrowserContext, Page } from '@playwright/test';

import type { AuthAccount, AuthAdapter } from '../../framework/auth/types';
import { AdminLoginPage } from './pages/admin/admin-login.page';
import { MallLoginPage } from './pages/mall/mall-login.page';

abstract class NewbeeAuthAdapter implements AuthAdapter {
  constructor(protected readonly baseUrl: string) {}

  abstract authenticate(page: Page, account: AuthAccount): Promise<void>;

  async isAuthenticated(context: BrowserContext): Promise<boolean> {
    const page = await context.newPage();
    try {
      await page.goto(this.baseUrl, { waitUntil: 'domcontentloaded' });
      return !/\/login(?:[/?#]|$)/i.test(page.url());
    } finally {
      await page.close();
    }
  }

  protected async waitForManualCaptcha(page: Page, successUrl: RegExp): Promise<void> {
    if (process.env.PW_HEADED !== '1') {
      throw new Error('Captcha requires headed authentication; run npm run auth:newbee:chrome');
    }
    await page.waitForURL(successUrl, { timeout: 180_000 });
  }
}

export class MallAuthAdapter extends NewbeeAuthAdapter {
  async authenticate(page: Page, account: AuthAccount): Promise<void> {
    const loginPage = new MallLoginPage(page);
    await page.goto(new URL('/login', this.baseUrl).toString(), { waitUntil: 'domcontentloaded' });
    if (await loginPage.hasCaptcha()) {
      await loginPage.fillCredentials(account.username, account.password);
      await loginPage.focusCaptcha();
      await this.waitForManualCaptcha(page, /(index|home|mall|\/$)/);
    } else {
      await loginPage.login(account.username, account.password);
    }
    await loginPage.expectLoginSuccess();
  }
}

export class AdminAuthAdapter extends NewbeeAuthAdapter {
  async authenticate(page: Page, account: AuthAccount): Promise<void> {
    const loginPage = new AdminLoginPage(page);
    await loginPage.goto(this.baseUrl);
    if (await loginPage.hasCaptcha()) {
      await loginPage.fillCredentials(account.username, account.password);
      await loginPage.focusCaptcha();
      await this.waitForManualCaptcha(page, /\/admin(?:\/index)?/);
    } else {
      await loginPage.login(account.username, account.password);
    }
    await loginPage.expectLoginSuccess();
  }
}
