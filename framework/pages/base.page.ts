import { expect, type Locator, type Page } from '@playwright/test';

export class BasePage {
  constructor(protected readonly page: Page) {}

  async goto(path: string): Promise<void> {
    await this.page.goto(path, { waitUntil: 'domcontentloaded' });
    await this.waitForPageReady();
  }

  async waitForPageReady(): Promise<void> {
    await this.page.waitForLoadState('domcontentloaded');
  }

  async expectTextVisible(text: string): Promise<void> {
    await expect(this.page.getByText(text, { exact: false }).first()).toBeVisible();
  }

  async expectToast(message: string): Promise<void> {
    const toast = this.page
      .locator('.el-message, .toast, .van-toast, .ivu-message, .message, [role="alert"]')
      .filter({ hasText: message })
      .first();
    await expect(toast).toBeVisible();
  }

  async clickByText(text: string): Promise<void> {
    await this.page.getByText(text, { exact: false }).first().click();
  }

  protected async findFirstVisible(locators: Locator[]): Promise<Locator> {
    for (const locator of locators) {
      const first = locator.first();
      if (await first.isVisible().catch(() => false)) {
        return first;
      }
    }
    // fallback: 如果都不可见，返回第一个（让 Playwright 自动等待）
    return locators[0].first();
  }
}
