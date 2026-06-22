import { expect, type Page } from '@playwright/test';
import { BasePage } from '../../../../framework/pages/base.page';

export class GoodsDetailPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  async setQuantity(quantity: number): Promise<void> {
    const quantityInput = this.page.locator('input[type="number"], input.goods-count, input.quantity').first();
    if (await quantityInput.count()) {
      await quantityInput.fill(String(quantity));
    }
  }

  async addToCart(): Promise<void> {
    await this.page
      .getByRole('button', { name: /加入购物车|add to cart/i })
      .or(this.page.locator('button:has-text("加入购物车")'))
      .first()
      .click();

    // 等待加购成功提示（容错：部分版本可能无 toast）
    await this.page
      .locator('.el-message, .toast, .van-toast, [role="alert"]')
      .filter({ hasText: /成功|已加入|success/i })
      .first()
      .waitFor({ timeout: 3_000 })
      .catch(() => {});
  }

  async buyNow(): Promise<void> {
    await this.page
      .getByRole('button', { name: /立即购买|buy now/i })
      .or(this.page.locator('button:has-text("立即购买")'))
      .first()
      .click();
  }

  async expectGoodsName(goodsName: string): Promise<void> {
    await expect(this.page.getByText(goodsName, { exact: false }).first()).toBeVisible();
  }
}
