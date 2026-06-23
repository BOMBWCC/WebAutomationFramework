import { EventEmitter } from 'node:events';

import type { Page, TestInfo } from '@playwright/test';
import { expect, it, vi } from 'vitest';

import { DiagnosticsCollector } from './collector';

it('attaches bounded diagnostics for failed tests and removes page listeners', async () => {
  const emitter = new EventEmitter();
  const page = Object.assign(emitter, {
    url: () => 'http://app.example/failure',
  }) as unknown as Page;
  const attach = vi.fn(async () => undefined);
  const testInfo = { attach, status: 'failed', expectedStatus: 'passed' } as unknown as TestInfo;
  const collector = DiagnosticsCollector.attach(page, testInfo);

  for (let index = 0; index < 105; index += 1) {
    emitter.emit('console', { type: () => 'error', text: () => `error-${index}` });
  }
  emitter.emit('pageerror', new Error('page failed'));

  await collector.dispose();

  expect(attach).toHaveBeenCalledOnce();
  const calls = attach.mock.calls as unknown as Array<
    [string, { body: Buffer; contentType: string }]
  >;
  const attachment = calls[0][1];
  const payload = JSON.parse(attachment.body.toString()) as { entries: unknown[]; url: string };
  expect(payload.entries).toHaveLength(100);
  expect(payload.url).toBe('http://app.example/failure');
  expect(emitter.listenerCount('console')).toBe(0);
  expect(emitter.listenerCount('pageerror')).toBe(0);
});

it('skips diagnostic attachments for passing tests', async () => {
  const emitter = new EventEmitter();
  const page = Object.assign(emitter, {
    url: () => 'http://app.example/success',
  }) as unknown as Page;
  const attach = vi.fn(async () => undefined);
  const testInfo = { attach, status: 'passed', expectedStatus: 'passed' } as unknown as TestInfo;
  const collector = DiagnosticsCollector.attach(page, testInfo);

  emitter.emit('console', { type: () => 'error', text: () => 'expected app noise' });

  await collector.dispose();

  expect(attach).not.toHaveBeenCalled();
  expect(emitter.listenerCount('console')).toBe(0);
});
