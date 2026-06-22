import type { RowDataPacket } from 'mysql2/promise';
import type { DatabaseAdapter } from '../../../framework/db/types';

export interface MallUser extends RowDataPacket {
  user_id: number;
  login_name: string;
  nick_name?: string;
  introduce_sign?: string;
  is_deleted?: number;
  locked_flag?: number;
  create_time?: Date;
}

export class UserRepository {
  constructor(private readonly db: DatabaseAdapter) {}

  async findByLoginName(loginName: string): Promise<MallUser | null> {
    const rows = await this.db.query<MallUser>(
      `SELECT user_id, login_name, nick_name, introduce_sign, is_deleted, locked_flag, create_time
       FROM tb_newbee_mall_user
       WHERE login_name = ?
       LIMIT 1`,
      [loginName],
    );
    return rows[0] ?? null;
  }

  async findByUserId(userId: number): Promise<MallUser | null> {
    const rows = await this.db.query<MallUser>(
      `SELECT user_id, login_name, nick_name, introduce_sign, is_deleted, locked_flag, create_time
       FROM tb_newbee_mall_user
       WHERE user_id = ?
       LIMIT 1`,
      [userId],
    );
    return rows[0] ?? null;
  }
}
