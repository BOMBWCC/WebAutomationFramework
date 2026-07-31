import { createHash } from 'node:crypto';
import path from 'node:path';

function safeSegment(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'value';
  const hash = createHash('sha256').update(value).digest('hex').slice(0, 8);
  return `${slug}-${hash}`;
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
