const PRODUCTION_READ_STATEMENTS = /^(SELECT|SHOW|EXPLAIN|DESCRIBE|DESC)\b/;

function firstStatement(sql: string): string {
  return sql
    .trim()
    .replace(/^(?:\s*\/\*[\s\S]*?\*\/\s*)+/, '')
    .replace(/^(?:\s*--.*(?:\r?\n|$))+/, '')
    .trim()
    .toUpperCase();
}

export function assertSqlAllowed(sql: string, appEnv: string): void {
  if (appEnv !== 'prod') {
    return;
  }

  if (!PRODUCTION_READ_STATEMENTS.test(firstStatement(sql))) {
    throw new Error('Only read-only SQL is allowed in production');
  }
}
