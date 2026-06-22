import { test as base, expect } from '@playwright/test';
import { DbClient } from '../clients/db/db.client';
import { GoodsRepository } from '../clients/db/goods.repository';
import { OrderRepository } from '../clients/db/order.repository';
import { UserRepository } from '../clients/db/user.repository';
import { MallOrderFlow } from '../flows/mall/order.flow';

type Fixtures = {
  db: DbClient;
  userRepo: UserRepository;
  goodsRepo: GoodsRepository;
  orderRepo: OrderRepository;
  mallOrderFlow: MallOrderFlow;
};

export const test = base.extend<Fixtures>({
  db: async ({}, use) => {
    const db = new DbClient();
    await db.connect();
    await use(db);
    await db.close();
  },

  userRepo: async ({ db }, use) => {
    await use(new UserRepository(db));
  },

  goodsRepo: async ({ db }, use) => {
    await use(new GoodsRepository(db));
  },

  orderRepo: async ({ db }, use) => {
    await use(new OrderRepository(db));
  },

  mallOrderFlow: async ({ page }, use) => {
    await use(new MallOrderFlow(page));
  },
});

export { expect };
