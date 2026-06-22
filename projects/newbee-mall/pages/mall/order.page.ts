import { expect, type Page } from '@playwright/test';
import { BasePage } from '../../../../framework/pages/base.page';

export class OrderPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  async submitOrder(): Promise<void> {
    await this.page
      .getByRole('button', { name: /提交订单|提交|submit order/i })
      .or(this.page.locator('button:has-text("提交订单")'))
      .or(this.page.locator('button:has-text("提交")'))
      .first()
      .click();
    await this.waitForPageReady();
  }

  async getOrderNo(): Promise<string | undefined> {
    const orderNoText = await this.page
      .locator('text=/订单号[:：]?\s*[A-Za-z0-9_-]+/')
      .first()
      .textContent()
      .catch(() => null);

    if (!orderNoText) {
      return undefined;
    }

    const match = orderNoText.match(/订单号[:：]?\s*([A-Za-z0-9_-]+)/);
    return match?.[1];
  }

  async expectSubmitSuccess(): Promise<void> {
    await expect(
      this.page.getByText(/订单提交成功|提交成功|订单号|success/i, { exact: false }).first(),
    ).toBeVisible();
  }
}
