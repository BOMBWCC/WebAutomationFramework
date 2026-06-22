import mysql, { type Pool, type ResultSetHeader, type RowDataPacket } from 'mysql2/promise';
import { env } from '../../config/env';

export class DbClient {
  private pool?: Pool;

  async connect(): Promise<void> {
    if (this.pool) {
      return;
    }

    try {
      this.pool = mysql.createPool({
        host: env.db.host,
        port: env.db.port,
        user: env.db.user,
        password: env.db.password,
        database: env.db.database,
        connectTimeout: 10_000,
        waitForConnections: true,
        connectionLimit: 5,
        queueLimit: 0,
      });
    } catch (error) {
      const details = [
        `host=${env.db.host}`,
        `port=${env.db.port}`,
        `database=${env.db.database}`,
        `user=${env.db.user}`,
      ].join(', ');

      const reason =
        error instanceof Error && 'code' in error
          ? `底层错误: ${String(error.code)}`
          : '底层错误: 未知';

      throw new Error(
        [
          `数据库连接失败: ${details}`,
          reason,
          '请检查 MySQL 服务是否已启动，以及 .env.test 中的 DB_HOST / DB_PORT / DB_USER / DB_PASSWORD / DB_NAME 是否正确。',
        ].join('\n'),
      );
    }
  }

  async query<T extends RowDataPacket>(sql: string, params: any[] = []): Promise<T[]> {
    if (!this.pool) {
      throw new Error('数据库未连接，请先调用 connect()');
    }

    const [rows] = await this.pool.execute(sql, params);
    return rows as T[];
  }

  async execute(sql: string, params: any[] = []): Promise<ResultSetHeader> {
    if (!this.pool) {
      throw new Error('数据库未连接，请先调用 connect()');
    }

    const normalizedSql = sql.trim().replace(/^\/\*[\s\S]*?\*\/\s*/g, '').replace(/^--.*\n/gm, '').trim().toUpperCase();
    if (
      env.appEnv === 'prod' &&
      (normalizedSql.startsWith('DELETE') ||
        normalizedSql.startsWith('TRUNCATE') ||
        normalizedSql.startsWith('DROP') ||
        normalizedSql.startsWith('UPDATE'))
    ) {
      throw new Error('生产环境禁止执行危险 SQL');
    }

    const [result] = await this.pool.execute(sql, params);
    return result as ResultSetHeader;
  }

  async close(): Promise<void> {
    await this.pool?.end();
    this.pool = undefined;
  }
}
