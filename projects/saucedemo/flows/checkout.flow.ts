import type { Page } from '@playwright/test';

import { SauceDemoCartPage } from '../pages/cart.page';
import { SauceDemoCheckoutCompletePage } from '../pages/checkout-complete.page';
import {
  type CheckoutCustomer,
  SauceDemoCheckoutInformationPage,
} from '../pages/checkout-information.page';
import { SauceDemoCheckoutOverviewPage } from '../pages/checkout-overview.page';
import { SauceDemoInventoryPage } from '../pages/inventory.page';

export interface CompleteOrderInput extends CheckoutCustomer {
  productName: string;
}

export interface CompleteOrderResult {
  productName: string;
  confirmation: string;
}

export class SauceDemoCheckoutFlow {
  private readonly inventory: SauceDemoInventoryPage;
  private readonly cart: SauceDemoCartPage;
  private readonly information: SauceDemoCheckoutInformationPage;
  private readonly overview: SauceDemoCheckoutOverviewPage;
  private readonly complete: SauceDemoCheckoutCompletePage;

  constructor(page: Page) {
    this.inventory = new SauceDemoInventoryPage(page);
    this.cart = new SauceDemoCartPage(page);
    this.information = new SauceDemoCheckoutInformationPage(page);
    this.overview = new SauceDemoCheckoutOverviewPage(page);
    this.complete = new SauceDemoCheckoutCompletePage(page);
  }

  async completeOrder(input: CompleteOrderInput): Promise<CompleteOrderResult> {
    await this.inventory.goto();
    await this.inventory.addProductToCart(input.productName);
    await this.inventory.openCart();
    await this.cart.expectProduct(input.productName);
    await this.cart.checkout();
    await this.information.continueWith(input);
    const productName = await this.overview.getProductName(input.productName);
    await this.overview.finish();
    const confirmation = await this.complete.getConfirmation();
    return { productName, confirmation };
  }
}
