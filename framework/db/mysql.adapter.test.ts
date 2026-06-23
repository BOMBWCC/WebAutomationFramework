import { describe, expect, it } from 'vitest';

import { MysqlAdapter } from './mysql.adapter';

const dbConfig = {
  enabled: true,
  host: '127.0.0.1',
  port: 3306,
  user: 'root',
  password: 'secret',
  database: 'app_test',
} as const;

describe('MysqlAdapter', () => {
  it('guards query() in production before reaching the database', async () => {
    const adapter = new MysqlAdapter(dbConfig, 'prod');

    await expect(adapter.query('DELETE FROM users')).rejects.toThrow(/read-only SQL/i);
  });
});
