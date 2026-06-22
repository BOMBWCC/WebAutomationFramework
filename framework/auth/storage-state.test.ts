import { expect, it } from 'vitest';

import { storageStatePath } from './storage-state';

it('isolates state by environment, role, and account', () => {
  expect(storageStatePath('staging', 'buyer', 'alice@example.com')).toBe(
    'auth/staging/buyer/alice-example-com.storageState.json',
  );
});
