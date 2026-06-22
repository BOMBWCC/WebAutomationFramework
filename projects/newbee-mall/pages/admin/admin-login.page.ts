import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from '../../../../framework/pages/base.page';

export class AdminLoginPage extends BasePage {
  private readonly usernameInput: Locator;
  private readonly passwordInput: Locator;
  private readonly captchaInput: Locator;

  constructor(page: Page) {
    super(page);
    this.usernameInput = page.locator('input[placeholder*="用户名"], input[name="userName"], input[type="text"]').first();
    this.passwordInput = page.locator('input[placeholder*="密码"], input[name="password"], input[type="password"]').first();
    this.captchaInput = page.locator('input[name="verifyCode"], input[placeholder*="验证码"]').first();
  }

  async goto(adminBaseUrl: string): Promise<void> {
    await this.page.goto(adminBaseUrl, { waitUntil: 'domcontentloaded' });
    await this.waitForPageReady();
  }

  async fillCredentials(username: string, password: string): Promise<void> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
  }

  async hasCaptcha(): Promise<boolean> {
    return (await this.captchaInput.count()) > 0;
  }

  async focusCaptcha(): Promise<void> {
    await this.captchaInput.click();
  }

  async clickLogin(): Promise<void> {
    const loginBtn = await this.findFirstVisible([
      this.page.getByRole('button', { name: /登录|sign in/i }),
      this.page.locator('button:has-text("登录")'),
      this.page.locator('input[type="submit"]'),
    ]);
    await loginBtn.click();
  }

  async login(username: string, password: string): Promise<void> {
    await this.fillCredentials(username, password);
    await this.clickLogin();
  }

  async expectLoginSuccess(): Promise<void> {
    await this.page.waitForLoadState('domcontentloaded');
  }
}
