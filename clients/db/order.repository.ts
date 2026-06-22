import type { RowDataPacket } from 'mysql2/promise';
import { env } from '../../config/env';
import { DbClient } from './db.client';

export interface MallOrder extends RowDataPacket {
  order_id: number;
  order_no: string;
  user_id: number;
  total_price: number;
  pay_status: number;
  order_status: number;
  create_time: Date;
}

export interface MallOrderItem extends RowDataPacket {
  order_item_id: number;
  order_id: number;
  goods_id: number;
  goods_name: string;
  goods_count: number;
  selling_price: number;
}

export class OrderRepository {
  constructor(private readonly db: DbClient) {}

  async findByOrderNo(orderNo: string): Promise<MallOrder | null> {
    const rows = await this.db.query<MallOrder>(
      `SELECT order_id, order_no, user_id, total_price, pay_status, order_status, create_time
       FROM tb_newbee_mall_order
       WHERE order_no = ?
       LIMIT 1`,
      [orderNo],
    );
    return rows[0] ?? null;
  }

  async findLatestByUserId(userId: number): Promise<MallOrder | null> {
    const rows = await this.db.query<MallOrder>(
      `SELECT order_id, order_no, user_id, total_price, pay_status, order_status, create_time
       FROM tb_newbee_mall_order
       WHERE user_id = ?
       ORDER BY create_time DESC, order_id DESC
       LIMIT 1`,
      [userId],
    );
    return rows[0] ?? null;
  }

  async findOrderItems(orderId: number): Promise<MallOrderItem[]> {
    return this.db.query<MallOrderItem>(
      `SELECT order_item_id, order_id, goods_id, goods_name, goods_count, selling_price
       FROM tb_newbee_mall_order_item
       WHERE order_id = ?
       ORDER BY order_item_id ASC`,
      [orderId],
    );
  }

  async findLatestOrderWithItemsByUserId(
    userId: number,
  ): Promise<{ order: MallOrder | null; items: MallOrderItem[] }> {
    const order = await this.findLatestByUserId(userId);
    if (!order) {
      return { order: null, items: [] };
    }

    const items = await this.findOrderItems(order.order_id);
    return { order, items };
  }

  async cleanAutoOrders(): Promise<{ orderItems: number; orders: number }> {
    if (env.appEnv === 'prod') {
      throw new Error('生产环境禁止清理 AUTO_ 订单');
    }

    const orderIds = await this.db.query<{ order_id: number } & RowDataPacket>(
      `SELECT order_id
       FROM tb_newbee_mall_order
       WHERE order_no LIKE 'AUTO\\_%' ESCAPE '\\'`,
    );

    if (orderIds.length === 0) {
      return { orderItems: 0, orders: 0 };
    }

    const ids = orderIds.map((row) => row.order_id);
    const placeholders = ids.map(() => '?').join(', ');

    const orderItemsResult = await this.db.execute(
      `DELETE FROM tb_newbee_mall_order_item
       WHERE order_id IN (${placeholders})`,
      ids,
    );
    const ordersResult = await this.db.execute(
      `DELETE FROM tb_newbee_mall_order
       WHERE order_id IN (${placeholders})`,
      ids,
    );

    return {
      orderItems: orderItemsResult.affectedRows,
      orders: ordersResult.affectedRows,
    };
  }
}
