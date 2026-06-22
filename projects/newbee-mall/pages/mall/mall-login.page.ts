import { expect, type Locator, type Page } from '@playwright/test';

import { BasePage } from '../../../../framework/pages/base.page';

export class MallLoginPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  async goto(): Promise<void> {
    await super.goto('/login');
  }

  async fillCredentials(username: string, password: string): Promise<void> {
    await this.findFirstUsable([
      this.page.locator('input[placeholder*="登录名"]'),
      this.page.locator('input[placeholder*="手机号"]'),
      this.page.locator('input[name="loginName"]'),
      this.page.locator('input[type="text"]').first(),
    ]).then((locator) => locator.fill(username));

    await this.findFirstUsable([
      this.page.locator('input[placeholder*="密码"]'),
      this.page.locator('input[name="password"]'),
      this.page.locator('input[type="password"]').first(),
    ]).then((locator) => locator.fill(password));
  }

  async login(username: string, password: string): Promise<void> {
    await this.fillCredentials(username, password);

    await this.findFirstUsable([
      this.page.getByRole('button', { name: /立即登录|登录|sign in/i }),
      this.page.locator('input[type="submit"][value*="登录"]'),
      this.page.locator('button:has-text("登录")'),
      this.page.locator('input[type="submit"]'),
    ]).then((locator) => locator.click());
  }

  async hasCaptcha(): Promise<boolean> {
    const captchaInput = this.page.locator('input[name="verifyCode"], input[placeholder*="验证码"]');
    return (await captchaInput.count()) > 0;
  }

  async focusCaptcha(): Promise<void> {
    await this.findFirstUsable([
      this.page.locator('input[name="verifyCode"]'),
      this.page.locator('input[placeholder*="验证码"]'),
    ]).then((locator) => locator.click());
  }

  async expectLoginSuccess(): Promise<void> {
    await expect(this.page).toHaveURL(/(index|home|mall|\/$)/);
  }

  private async findFirstUsable(locators: Locator[]): Promise<Locator> {
    for (const locator of locators) {
      if (await locator.count()) {
        return locator.first();
      }
    }

    throw new Error('未找到可用的登录页元素');
  }
}
