import type { RowDataPacket } from 'mysql2/promise';
import { env } from '../../config/env';
import { DbClient } from './db.client';

export interface MallGoods extends RowDataPacket {
  goods_id: number;
  goods_name: string;
  goods_intro?: string;
  goods_cover_img?: string;
  selling_price?: number;
  stock_num?: number;
  tag?: string;
  goods_sell_status?: number;
  create_time?: Date;
}

export class GoodsRepository {
  constructor(private readonly db: DbClient) {}

  async findByGoodsName(goodsName: string): Promise<MallGoods | null> {
    const rows = await this.db.query<MallGoods>(
      `SELECT goods_id, goods_name, goods_intro, goods_cover_img, selling_price, stock_num, tag, goods_sell_status, create_time
       FROM tb_newbee_mall_goods_info
       WHERE goods_name = ?
       LIMIT 1`,
      [goodsName],
    );
    return rows[0] ?? null;
  }

  async findByGoodsId(goodsId: number): Promise<MallGoods | null> {
    const rows = await this.db.query<MallGoods>(
      `SELECT goods_id, goods_name, goods_intro, goods_cover_img, selling_price, stock_num, tag, goods_sell_status, create_time
       FROM tb_newbee_mall_goods_info
       WHERE goods_id = ?
       LIMIT 1`,
      [goodsId],
    );
    return rows[0] ?? null;
  }

  async findAvailableGoods(): Promise<MallGoods | null> {
    const rows = await this.db.query<MallGoods>(
      `SELECT goods_id, goods_name, goods_intro, goods_cover_img, selling_price, stock_num, tag, goods_sell_status, create_time
       FROM tb_newbee_mall_goods_info
       WHERE goods_sell_status = 0
         AND stock_num > 0
       ORDER BY goods_id DESC
       LIMIT 1`,
    );
    return rows[0] ?? null;
  }

  async cleanAutoGoods(): Promise<number> {
    if (env.appEnv === 'prod') {
      throw new Error('生产环境禁止清理 AUTO_ 商品');
    }

    const result = await this.db.execute(
      `DELETE FROM tb_newbee_mall_goods_info
       WHERE goods_name LIKE 'AUTO\\_%' ESCAPE '\\'`,
    );
    return result.affectedRows;
  }
}
