import { describe, expect, it } from 'vitest';

import { assertSqlAllowed } from './sql-guard';

describe('assertSqlAllowed', () => {
  it.each([
    'UPDATE users SET name = ?',
    'DELETE FROM users',
    'TRUNCATE TABLE users',
    'DROP TABLE users',
  ])('rejects production mutation: %s', (sql) => {
    expect(() => assertSqlAllowed(sql, 'prod')).toThrow(/production/i);
  });

  it('allows selects in production', () => {
    expect(() => assertSqlAllowed('SELECT 1', 'prod')).not.toThrow();
  });
});
