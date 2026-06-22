import { test as frameworkTest, expect } from '../../../framework/fixtures/test';
import type { ResultSetHeader } from 'mysql2/promise';

import type { DatabaseAdapter } from '../../../framework/db/types';
import { MallOrderFlow } from '../flows/order.flow';
import { GoodsRepository } from '../repositories/goods.repository';
import { OrderRepository } from '../repositories/order.repository';
import { UserRepository } from '../repositories/user.repository';

interface NewbeeMallFixtures {
  mallOrderFlow: MallOrderFlow;
  userRepo: UserRepository;
  goodsRepo: GoodsRepository;
  orderRepo: OrderRepository;
}

export const test = frameworkTest.extend<NewbeeMallFixtures>({
  mallOrderFlow: async ({ page }, use) => {
    await use(new MallOrderFlow(page));
  },
  userRepo: async ({ db }, use) => {
    if (!db) throw new Error('newbee-mall repositories require DB_ENABLED=true');
    await use(new UserRepository(db));
  },
  goodsRepo: async ({ db }, use) => {
    if (!db) throw new Error('newbee-mall repositories require DB_ENABLED=true');
    await use(new GoodsRepository(db as DatabaseAdapter<ResultSetHeader>));
  },
  orderRepo: async ({ db }, use) => {
    if (!db) throw new Error('newbee-mall repositories require DB_ENABLED=true');
    await use(new OrderRepository(db as DatabaseAdapter<ResultSetHeader>));
  },
});

export { expect };
