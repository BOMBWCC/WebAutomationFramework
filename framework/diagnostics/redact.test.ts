import { expect, it } from 'vitest';

import { redact } from './redact';

it('redacts nested credentials and authorization headers', () => {
  expect(
    redact({
      password: 'secret',
      headers: { Authorization: 'Bearer abc' },
      nested: [{ accessToken: 'token-value', value: 'ok' }],
    }),
  ).toEqual({
    password: '[REDACTED]',
    headers: { Authorization: '[REDACTED]' },
    nested: [{ accessToken: '[REDACTED]', value: 'ok' }],
  });
});

it('supports project-defined sensitive keys', () => {
  expect(redact({ apiKey: 'abc' }, ['apiKey'])).toEqual({ apiKey: '[REDACTED]' });
});
