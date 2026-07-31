import { test as frameworkTest, expect } from '../../../framework/fixtures/test';

import { SauceDemoCheckoutFlow } from '../flows/checkout.flow';

interface SauceDemoFixtures {
  sauceDemoCheckout: SauceDemoCheckoutFlow;
}

export const test = frameworkTest.extend<SauceDemoFixtures>({
  sauceDemoCheckout: async ({ page }, use) => {
    await use(new SauceDemoCheckoutFlow(page));
  },
});

export { expect };
