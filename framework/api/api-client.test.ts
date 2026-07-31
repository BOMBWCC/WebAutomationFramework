import type { APIRequestContext, APIResponse } from '@playwright/test';
import { describe, expect, it, vi } from 'vitest';

import { ApiClient } from './api-client';

function response(ok: boolean, status: number): APIResponse {
  return {
    ok: () => ok,
    status: () => status,
    statusText: () => (ok ? 'OK' : 'Bad Request'),
  } as APIResponse;
}

describe('ApiClient', () => {
  it('merges common and request headers', async () => {
    const context = {
      fetch: vi.fn(async () => response(true, 200)),
      dispose: vi.fn(async () => undefined),
    } as unknown as APIRequestContext;
    const client = new ApiClient(context, 'http://api.example/', { 'x-suite': 'e2e' });

    await client.request('POST', '/orders', { headers: { 'x-case': 'create' } });

    expect(context.fetch).toHaveBeenCalledWith('http://api.example/orders', {
      headers: { 'x-suite': 'e2e', 'x-case': 'create' },
      method: 'POST',
    });
  });

  it.each([
    ['http://api.example/v1', '/users'],
    ['http://api.example/v1/', 'users'],
  ])('preserves a nested API base path for %s + %s', async (baseUrl, requestPath) => {
    const context = {
      fetch: vi.fn(async () => response(true, 200)),
      dispose: vi.fn(async () => undefined),
    } as unknown as APIRequestContext;
    const client = new ApiClient(context, baseUrl);

    await client.request('GET', requestPath);

    expect(context.fetch).toHaveBeenCalledWith('http://api.example/v1/users', {
      headers: {},
      method: 'GET',
    });
  });

  it('throws actionable details for non-success responses', async () => {
    const context = {
      fetch: vi.fn(async () => response(false, 400)),
      dispose: vi.fn(async () => undefined),
    } as unknown as APIRequestContext;
    const client = new ApiClient(context, 'http://api.example/');

    await expect(client.request('GET', '/users')).rejects.toThrow(
      'API request failed: GET http://api.example/users returned 400 Bad Request',
    );
  });

  it('disposes its request context once', async () => {
    const context = {
      fetch: vi.fn(),
      dispose: vi.fn(async () => undefined),
    } as unknown as APIRequestContext;
    const client = new ApiClient(context, 'http://api.example/');

    await client.dispose();
    await client.dispose();

    expect(context.dispose).toHaveBeenCalledOnce();
  });
});
