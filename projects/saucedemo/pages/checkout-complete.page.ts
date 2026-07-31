import { expect, type Page } from '@playwright/test';

import { BasePage } from '../../../framework/pages/base.page';

export class SauceDemoCheckoutCompletePage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  async getConfirmation(): Promise<string> {
    const heading = this.page.locator('[data-test="complete-header"]');
    await expect(heading).toBeVisible();
    return (await heading.textContent())?.trim() ?? '';
  }
}
