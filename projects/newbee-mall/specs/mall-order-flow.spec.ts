import { loadNewbeeMallEnvironment } from '../config';
import { orderData } from '../data/orders';
import { test, expect } from '../fixtures/test';

const projectEnv = loadNewbeeMallEnvironment();

test.describe('前台商城下单流程', () => {
  test.use({ role: 'buyer' });

  test('@smoke 用户可以搜索商品并提交订单，数据库生成订单记录', async ({
    mallOrderFlow,
    userRepo,
    goodsRepo,
    orderRepo,
  }) => {
    const user = await userRepo.findByLoginName(projectEnv.mallUsername);
    expect(user, `测试用户 ${projectEnv.mallUsername} 在数据库中不存在`).not.toBeNull();

    const goods = await goodsRepo.findAvailableGoods();
    expect(goods, '未找到可售商品，请确保数据库中有上架且有库存的商品').not.toBeNull();

    const result = await mallOrderFlow.placeOrder({
      goodsName: goods!.goods_name,
      quantity: 1,
    });

    const order = result.orderNo
      ? await orderRepo.findByOrderNo(result.orderNo)
      : await orderRepo.findLatestByUserId(user!.user_id);

    expect(order, '下单后未在数据库中找到对应订单记录').not.toBeNull();
    expect(order!.user_id).toBe(user!.user_id);
    expect(orderData.validOrderStatuses).toContain(order!.order_status);
    expect(orderData.validPayStatuses).toContain(order!.pay_status);

    const items = await orderRepo.findOrderItems(order!.order_id);
    expect(items.length).toBeGreaterThan(0);
    expect(items.some((item) => item.goods_name.includes(goods!.goods_name))).toBeTruthy();
  });
});
