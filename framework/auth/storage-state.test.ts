import path from 'node:path';

import { expect, it } from 'vitest';

import { storageStatePath } from './storage-state';

it('isolates state by environment, role, and account', () => {
  expect(storageStatePath('staging', 'buyer', 'alice@example.com')).toMatch(
    /^auth\/staging-[a-f0-9]{8}\/buyer-[a-f0-9]{8}\/alice-example-com-[a-f0-9]{8}\.storageState\.json$/,
  );
});

it('does not collide when different account IDs share the same slug', () => {
  const first = storageStatePath('test', 'buyer', 'a@b');
  const second = storageStatePath('test', 'buyer', 'a-b');

  expect(first).not.toBe(second);
});

it('creates non-empty deterministic segments for non-ASCII values', () => {
  const first = storageStatePath('测试', '买家', '用户甲');
  const second = storageStatePath('测试', '买家', '用户甲');

  expect(first).toBe(second);
  expect(path.basename(first)).toMatch(/^value-[a-f0-9]{8}\.storageState\.json$/);
});
