import { expect, type Locator, type Page } from '@playwright/test';

import { BasePage } from '../../../framework/pages/base.page';

export class SauceDemoInventoryPage extends BasePage {
  readonly inventoryList: Locator;
  readonly cartLink: Locator;

  constructor(page: Page) {
    super(page);
    this.inventoryList = page.locator('[data-test="inventory-list"]');
    this.cartLink = page.locator('[data-test="shopping-cart-link"]');
  }

  async goto(): Promise<void> {
    await super.goto('/inventory.html');
    await expect(this.inventoryList).toBeVisible();
  }

  async addProductToCart(productName: string): Promise<void> {
    const item = this.page.locator('.inventory_item').filter({ hasText: productName });
    await expect(item).toHaveCount(1);
    await item.locator('[data-test^="add-to-cart"]').click();
  }

  async openCart(): Promise<void> {
    await this.cartLink.click();
  }
}
