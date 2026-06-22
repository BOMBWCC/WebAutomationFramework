import { describe, expect, it } from 'vitest';

import { shouldRethrowCleanupFailure } from './cleanup-policy';

describe('shouldRethrowCleanupFailure', () => {
  it('fails a test whose original result matched expectations', () => {
    expect(shouldRethrowCleanupFailure('passed', 'passed')).toBe(true);
  });

  it('preserves an existing test failure', () => {
    expect(shouldRethrowCleanupFailure('failed', 'passed')).toBe(false);
  });
});
