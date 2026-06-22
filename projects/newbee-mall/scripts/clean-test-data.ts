import { loadConfig } from '../../../framework/config/load-config';
import { MysqlAdapter } from '../../../framework/db/mysql.adapter';
import { GoodsRepository } from '../repositories/goods.repository';
import { OrderRepository } from '../repositories/order.repository';

async function main(): Promise<void> {
  const config = loadConfig();
  if (config.appEnv === 'prod') {
    throw new Error('生产环境禁止执行清理脚本');
  }

  const db = new MysqlAdapter(config.db, config.appEnv);
  await db.connect();

  try {
    const orderRepo = new OrderRepository(db);
    const goodsRepo = new GoodsRepository(db);

    const orderResult = await orderRepo.cleanAutoOrders();
    const goodsCount = await goodsRepo.cleanAutoGoods();

    console.log(`已清理 AUTO_ 订单明细: ${orderResult.orderItems}`);
    console.log(`已清理 AUTO_ 订单: ${orderResult.orders}`);
    console.log(`已清理 AUTO_ 商品: ${goodsCount}`);
  } finally {
    await db.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
