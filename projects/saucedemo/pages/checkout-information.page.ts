import type { Page } from '@playwright/test';

import { BasePage } from '../../../framework/pages/base.page';

export interface CheckoutCustomer {
  firstName: string;
  lastName: string;
  postalCode: string;
}

export class SauceDemoCheckoutInformationPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  async continueWith(customer: CheckoutCustomer): Promise<void> {
    await this.page.locator('[data-test="firstName"]').fill(customer.firstName);
    await this.page.locator('[data-test="lastName"]').fill(customer.lastName);
    await this.page.locator('[data-test="postalCode"]').fill(customer.postalCode);
    await this.page.locator('[data-test="continue"]').click();
  }
}
