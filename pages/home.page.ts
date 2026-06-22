import { expect, type Locator, type Page } from '@playwright/test';

import { BasePage } from '../framework/pages/base.page';

export class HomePage extends BasePage {
  readonly readyHeading: Locator;
  readonly documentationLink: Locator;

  constructor(page: Page) {
    super(page);
    this.readyHeading = page.getByRole('heading', { name: 'Playwright template ready' });
    this.documentationLink = page.getByTestId('docs-link');
  }

  async goto(): Promise<void> {
    await super.goto('/');
    await expect(this.readyHeading).toBeVisible();
  }

  async openDocumentation(): Promise<void> {
    await this.documentationLink.click();
  }
}
