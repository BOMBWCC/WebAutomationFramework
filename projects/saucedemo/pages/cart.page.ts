import { expect, type Page } from '@playwright/test';

import { BasePage } from '../../../framework/pages/base.page';

export class SauceDemoCartPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  async expectProduct(productName: string): Promise<void> {
    const item = this.page.locator('[data-test="inventory-item"]').filter({ hasText: productName });
    await expect(item).toHaveCount(1);
  }

  async checkout(): Promise<void> {
    await this.page.locator('[data-test="checkout"]').click();
  }
}
