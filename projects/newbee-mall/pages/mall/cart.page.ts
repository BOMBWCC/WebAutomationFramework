import { expect, type Page } from '@playwright/test';

import { BasePage } from '../../../../framework/pages/base.page';

export class CartPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  async goto(): Promise<void> {
    await super.goto('/shop-cart');
  }

  async selectGoods(goodsName: string): Promise<void> {
    const row = this.page.locator('tr, li, .cart-item, .goods-item').filter({ hasText: goodsName }).first();
    const checkbox = row.locator('input[type="checkbox"], .check-box, .checkbox').first();
    if (await checkbox.count()) {
      const inputType = await checkbox.evaluate((element) => element.tagName.toLowerCase());
      if (inputType === 'input') {
        await checkbox.check();
      } else {
        await checkbox.click();
      }
    }
  }

  async checkout(): Promise<void> {
    await this.page
      .getByRole('button', { name: /去结算|结算|checkout/i })
      .or(this.page.locator('button:has-text("去结算")'))
      .or(this.page.locator('button:has-text("结算")'))
      .first()
      .click();
    await this.waitForPageReady();
  }

  async expectGoodsInCart(goodsName: string): Promise<void> {
    await expect(this.page.getByText(goodsName, { exact: false }).first()).toBeVisible();
  }
}
