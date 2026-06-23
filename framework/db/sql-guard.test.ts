import { describe, expect, it } from 'vitest';

import { assertSqlAllowed } from './sql-guard';

describe('assertSqlAllowed', () => {
  it.each([
    'UPDATE users SET name = ?',
    'DELETE FROM users',
    'TRUNCATE TABLE users',
    'DROP TABLE users',
    'INSERT INTO users(name) VALUES(?)',
    'REPLACE INTO users(id, name) VALUES(1, ?)',
    'ALTER TABLE users ADD COLUMN nickname varchar(255)',
    'CREATE TABLE users(id int)',
    'CALL rebuild_user_index()',
  ])('rejects production mutation: %s', (sql) => {
    expect(() => assertSqlAllowed(sql, 'prod')).toThrow(/production/i);
  });

  it.each([
    'SELECT 1',
    '/* read */ SELECT * FROM users',
    '-- read path\nSHOW TABLES',
    'EXPLAIN SELECT * FROM users',
    'DESCRIBE users',
  ])('allows read-only SQL in production: %s', (sql) => {
    expect(() => assertSqlAllowed(sql, 'prod')).not.toThrow();
  });

  it('does not restrict non-production SQL', () => {
    expect(() => assertSqlAllowed('DELETE FROM users', 'test')).not.toThrow();
  });
});
