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

it('redacts sensitive URL query parameters embedded in diagnostic text', () => {
  expect(redact('GET https://app.example/callback?token=abc123&next=%2Fhome')).toBe(
    'GET https://app.example/callback?token=%5BREDACTED%5D&next=%2Fhome',
  );
});

it('redacts bearer credentials embedded in console text', () => {
  expect(redact('Authorization: Bearer abc.def.ghi')).toBe('Authorization: [REDACTED]');
});

it('redacts project-defined credential assignments embedded in text', () => {
  expect(redact('tenantKey=secret-value status=failed', ['tenantKey'])).toBe(
    'tenantKey=[REDACTED] status=failed',
  );
});
