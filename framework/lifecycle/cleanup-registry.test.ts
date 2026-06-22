import { describe, expect, it } from 'vitest';

import { CleanupRegistry, CleanupRegistryError } from './cleanup-registry';

describe('CleanupRegistry', () => {
  it('runs registered cleanup actions in reverse order', async () => {
    const calls: string[] = [];
    const registry = new CleanupRegistry();
    registry.register('user', async () => {
      calls.push('user');
    });
    registry.register('order', async () => {
      calls.push('order');
    });

    await registry.run();

    expect(calls).toEqual(['order', 'user']);
  });

  it('runs every cleanup action and aggregates failures', async () => {
    const calls: string[] = [];
    const registry = new CleanupRegistry();
    registry.register('first', async () => {
      calls.push('first');
      throw new Error('first failed');
    });
    registry.register('second', async () => {
      calls.push('second');
      throw new Error('second failed');
    });

    const error = await registry.run().catch((cause: unknown) => cause);

    expect(calls).toEqual(['second', 'first']);
    expect(error).toBeInstanceOf(CleanupRegistryError);
    expect((error as CleanupRegistryError).failures).toHaveLength(2);
  });
});
