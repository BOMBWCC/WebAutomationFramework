import path from 'node:path';

function safeSegment(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function storageStatePath(
  environment: string,
  role: string,
  accountId: string,
  authDir = 'auth',
): string {
  return path.join(
    authDir,
    safeSegment(environment),
    safeSegment(role),
    `${safeSegment(accountId)}.storageState.json`,
  );
}
