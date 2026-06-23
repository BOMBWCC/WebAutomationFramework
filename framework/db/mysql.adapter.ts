import mysql, { type Pool, type ResultSetHeader, type RowDataPacket } from 'mysql2/promise';

import type { FrameworkConfig } from '../config/types';
import { assertSqlAllowed } from './sql-guard';
import type { DatabaseAdapter, QueryParameters } from './types';

type MysqlConfig = FrameworkConfig['db'];

export class MysqlAdapter implements DatabaseAdapter<ResultSetHeader> {
  private pool?: Pool;

  constructor(
    private readonly config: MysqlConfig,
    private readonly appEnv: string,
  ) {
    if (!config.enabled) {
      throw new Error('Cannot create MysqlAdapter while DB_ENABLED=false');
    }
  }

  async connect(): Promise<void> {
    if (this.pool) {
      return;
    }

    this.pool = mysql.createPool({
      host: this.config.host,
      port: this.config.port,
      user: this.config.user,
      password: this.config.password,
      database: this.config.database,
      connectTimeout: 10_000,
      waitForConnections: true,
      connectionLimit: 5,
      queueLimit: 0,
    });
  }

  async query<T>(sql: string, params: QueryParameters = []): Promise<T[]> {
    assertSqlAllowed(sql, this.appEnv);
    const pool = this.requirePool();
    const [rows] = await pool.execute(sql, [...params]);
    return rows as RowDataPacket[] as T[];
  }

  async execute(sql: string, params: QueryParameters = []): Promise<ResultSetHeader> {
    assertSqlAllowed(sql, this.appEnv);
    const pool = this.requirePool();
    const [result] = await pool.execute(sql, [...params]);
    return result as ResultSetHeader;
  }

  async close(): Promise<void> {
    await this.pool?.end();
    this.pool = undefined;
  }

  private requirePool(): Pool {
    if (!this.pool) {
      throw new Error('Database is not connected; call connect() first');
    }
    return this.pool;
  }
}
