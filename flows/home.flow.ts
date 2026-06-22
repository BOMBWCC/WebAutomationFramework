import type { Page } from '@playwright/test';

import { HomePage } from '../pages/home.page';

export class HomeFlow {
  private readonly homePage: HomePage;

  constructor(page: Page) {
    this.homePage = new HomePage(page);
  }

  async openDocumentation(): Promise<void> {
    await this.homePage.goto();
    await this.homePage.openDocumentation();
  }
}
