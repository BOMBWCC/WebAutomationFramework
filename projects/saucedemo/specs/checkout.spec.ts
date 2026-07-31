import { loadSauceDemoEnvironment } from '../config';
import { test, expect } from '../fixtures/test';

const environment = loadSauceDemoEnvironment();

test.describe('SauceDemo checkout', () => {
  test.use({ role: 'shopper' });

  test('@smoke shopper can complete an order', async ({ sauceDemoCheckout }) => {
    const result = await sauceDemoCheckout.completeOrder({
      productName: environment.productName,
      firstName: 'Playwright',
      lastName: 'Tester',
      postalCode: '10001',
    });

    expect(result.productName).toBe(environment.productName);
    expect(result.confirmation).toBe('Thank you for your order!');
  });
});
