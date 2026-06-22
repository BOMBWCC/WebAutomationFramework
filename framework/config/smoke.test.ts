import { describe, expect, it } from 'vitest';

import { loadConfig } from './load-config';

describe('framework core', () => {
  it('exports the configuration loader', () => {
    expect(loadConfig).toBeTypeOf('function');
  });
});
