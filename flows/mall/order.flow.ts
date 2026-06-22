import type { Page } from '@playwright/test';
import { CartPage } from '../../pages/mall/cart.page';
import { GoodsDetailPage } from '../../pages/mall/goods-detail.page';
import { MallHomePage } from '../../pages/mall/mall-home.page';
import { OrderPage } from '../../pages/mall/order.page';

export class MallOrderFlow {
  private readonly mallHomePage: MallHomePage;
  private readonly goodsDetailPage: GoodsDetailPage;
  private readonly cartPage: CartPage;
  private readonly orderPage: OrderPage;

  constructor(private readonly page: Page) {
    this.mallHomePage = new MallHomePage(page);
    this.goodsDetailPage = new GoodsDetailPage(page);
    this.cartPage = new CartPage(page);
    this.orderPage = new OrderPage(page);
  }

  async placeOrder(data: {
    goodsName: string;
    quantity?: number;
  }): Promise<{
    orderNo?: string;
  }> {
    await this.mallHomePage.goto();
    await this.mallHomePage.searchGoods(data.goodsName);
    await this.mallHomePage.expectGoodsVisible(data.goodsName);
    await this.mallHomePage.openGoods(data.goodsName);

    await this.goodsDetailPage.expectGoodsName(data.goodsName);
    if (data.quantity && data.quantity > 1) {
      await this.goodsDetailPage.setQuantity(data.quantity);
    }
    await this.goodsDetailPage.addToCart();

    await this.cartPage.goto();
    await this.cartPage.expectGoodsInCart(data.goodsName);
    await this.cartPage.selectGoods(data.goodsName);
    await this.cartPage.checkout();

    await this.orderPage.submitOrder();
    const orderNo = await this.orderPage.getOrderNo();

    return { orderNo };
  }
}
