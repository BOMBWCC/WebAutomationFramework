import { expect, type Page } from '@playwright/test';

import { BasePage } from '../../../framework/pages/base.page';

export class SauceDemoCheckoutOverviewPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  async getProductName(productName: string): Promise<string> {
    const itemName = this.page.locator('[data-test="inventory-item-name"]').filter({
      hasText: productName,
    });
    await expect(itemName).toHaveCount(1);
    return (await itemName.textContent())?.trim() ?? '';
  }

  async finish(): Promise<void> {
    await this.page.locator('[data-test="finish"]').click();
  }
}
