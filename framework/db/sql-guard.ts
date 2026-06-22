function firstStatement(sql: string): string {
  return sql
    .trim()
    .replace(/^\/\*[\s\S]*?\*\//, '')
    .replace(/^\s*--.*$/gm, '')
    .trim()
    .toUpperCase();
}

export function assertSqlAllowed(sql: string, appEnv: string): void {
  if (appEnv === 'prod' && /^(UPDATE|DELETE|TRUNCATE|DROP)\b/.test(firstStatement(sql))) {
    throw new Error('Database mutation is forbidden in production');
  }
}
