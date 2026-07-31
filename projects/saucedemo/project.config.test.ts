import { describe, expect, it } from 'vitest';

import { createSauceDemoProject } from './project.config';

describe('SauceDemo project adapter', () => {
  it('declares one shopper account without a database dependency', () => {
    const project = createSauceDemoProject({
      SAUCEDEMO_BASE_URL: 'https://www.saucedemo.com',
      SAUCEDEMO_USERNAME: 'standard_user',
      SAUCEDEMO_PASSWORD: 'secret_sauce',
    });

    expect(project.name).toBe('saucedemo');
    expect(Object.keys(project.roles ?? {})).toEqual(['shopper']);
    expect(project.roles?.shopper.accounts).toEqual([
      { id: 'default-shopper', username: 'standard_user', password: 'secret_sauce' },
    ]);
    expect(project.createDatabase).toBeUndefined();
  });
});
