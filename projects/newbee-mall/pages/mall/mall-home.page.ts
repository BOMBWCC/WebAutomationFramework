import { expect, type Locator, type Page } from '@playwright/test';

import { BasePage } from '../../../../framework/pages/base.page';

export class MallHomePage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  async goto(): Promise<void> {
    await super.goto('/');
  }

  async searchGoods(goodsName: string): Promise<void> {
    const input = await this.findFirstVisible([
      this.page.locator('input[placeholder*="搜索"]'),
      this.page.locator('input[placeholder*="商品"]'),
      this.page.locator('input[type="search"]'),
      this.page.locator('input[type="text"]').first(),
    ]);
    await input.fill(goodsName);
    await input.press('Enter');
    await this.waitForPageReady();
  }

  async openGoods(goodsName: string): Promise<void> {
    const goodsLink = this.page
      .locator('a, .goods-item, .search-item, .product-item, li')
      .filter({ hasText: goodsName })
      .first();
    await goodsLink.click();
    await this.waitForPageReady();
  }

  async expectGoodsVisible(goodsName: string): Promise<void> {
    await expect(this.page.getByText(goodsName, { exact: false }).first()).toBeVisible();
  }


}
