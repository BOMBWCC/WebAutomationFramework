/**
 * 验证测试数据就绪状态
 * 注意：当前脚本仅验证数据存在性，不会创建/插入任何数据。
 * 如需实际造数，请扩展此脚本添加 INSERT 逻辑。
 */
import { loadConfig } from '../../../framework/config/load-config';
import { MysqlAdapter } from '../../../framework/db/mysql.adapter';
import { loadNewbeeMallEnvironment } from '../config';
import { GoodsRepository } from '../repositories/goods.repository';
import { UserRepository } from '../repositories/user.repository';

async function main(): Promise<void> {
  const config = loadConfig();
  const projectEnv = loadNewbeeMallEnvironment();
  console.log(
    `检查数据库连接: mysql://${config.db.user}@${config.db.host}:${config.db.port}/${config.db.database}`,
  );

  const db = new MysqlAdapter(config.db, config.appEnv);
  await db.connect();

  try {
    const userRepo = new UserRepository(db);
    const goodsRepo = new GoodsRepository(db);

    const user = await userRepo.findByLoginName(projectEnv.mallUsername);
    if (!user) {
      throw new Error(`测试用户不存在: ${projectEnv.mallUsername}`);
    }

    const goods = await goodsRepo.findAvailableGoods();
    if (!goods) {
      throw new Error('未找到可售商品，请先在 newbee-mall 中准备至少一个上架且有库存的商品');
    }

    console.log(`测试用户已就绪: ${user.login_name} (user_id=${user.user_id})`);
    console.log(`可售商品已就绪: ${goods.goods_name} (goods_id=${goods.goods_id})`);
  } finally {
    await db.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
