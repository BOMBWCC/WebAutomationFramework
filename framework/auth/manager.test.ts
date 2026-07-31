import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import type { Browser, BrowserContext, Page } from '@playwright/test';
import { describe, expect, it, vi } from 'vitest';

import { AuthManager } from './manager';
import { storageStatePath } from './storage-state';
import type { AuthAdapter } from './types';

function fakeContext(statePath: string): BrowserContext {
  return {
    newPage: vi.fn(async () => ({}) as Page),
    storageState: vi.fn(async (options?: { path?: string }) => {
      const outputPath = options?.path ?? statePath;
      fs.mkdirSync(path.dirname(outputPath), { recursive: true });
      fs.writeFileSync(outputPath, '{}');
      return { cookies: [], origins: [] };
    }),
    close: vi.fn(async () => undefined),
  } as unknown as BrowserContext;
}

describe('AuthManager', () => {
  it('creates state for a configured role and account', async () => {
    const authDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-auth-'));
    const expectedPath = storageStatePath('test', 'buyer', 'alice', authDir);
    const context = fakeContext(expectedPath);
    const browser = { newContext: vi.fn(async () => context) } as unknown as Browser;
    const adapter: AuthAdapter = {
      authenticate: vi.fn(async () => undefined),
      isAuthenticated: vi.fn(async () => true),
    };
    const manager = new AuthManager({
      browser,
      environment: 'test',
      authDir,
      roles: {
        buyer: {
          adapter,
          accounts: [{ id: 'alice', username: 'alice', password: 'secret' }],
        },
      },
    });

    const result = await manager.ensureState('buyer', 'alice');

    expect(result).toBe(expectedPath);
    expect(adapter.authenticate).toHaveBeenCalledOnce();
    expect(context.close).toHaveBeenCalledOnce();
  });

  it('reuses a valid cached state without authenticating again', async () => {
    const authDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-auth-'));
    const statePath = storageStatePath('test', 'buyer', 'alice', authDir);
    fs.mkdirSync(path.dirname(statePath), { recursive: true });
    fs.writeFileSync(statePath, '{}');
    const context = fakeContext(statePath);
    const browser = { newContext: vi.fn(async () => context) } as unknown as Browser;
    const adapter: AuthAdapter = {
      authenticate: vi.fn(async () => undefined),
      isAuthenticated: vi.fn(async () => true),
    };
    const manager = new AuthManager({
      browser,
      environment: 'test',
      authDir,
      roles: {
        buyer: {
          adapter,
          accounts: [{ id: 'alice', username: 'alice', password: 'secret' }],
        },
      },
    });

    await manager.ensureState('buyer', 'alice');

    expect(adapter.isAuthenticated).toHaveBeenCalledOnce();
    expect(adapter.authenticate).not.toHaveBeenCalled();
  });

  it('serializes concurrent state creation for the same role and account', async () => {
    const authDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-auth-'));
    const statePath = storageStatePath('test', 'buyer', 'alice', authDir);
    const context = fakeContext(statePath);
    const browser = { newContext: vi.fn(async () => context) } as unknown as Browser;
    const adapter: AuthAdapter = {
      authenticate: vi.fn(async () => undefined),
      isAuthenticated: vi.fn(async () => fs.existsSync(statePath)),
    };
    const manager = new AuthManager({
      browser,
      environment: 'test',
      authDir,
      roles: {
        buyer: {
          adapter,
          accounts: [{ id: 'alice', username: 'alice', password: 'secret' }],
        },
      },
    });

    const results = await Promise.all([
      manager.ensureState('buyer', 'alice'),
      manager.ensureState('buyer', 'alice'),
    ]);

    expect(results).toEqual([statePath, statePath]);
    expect(adapter.authenticate).toHaveBeenCalledOnce();
    expect(fs.existsSync(`${statePath}.lock`)).toBe(false);
  });

  it('keeps a slow authentication lock alive with heartbeats', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
    const authDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-auth-'));
    const statePath = storageStatePath('test', 'buyer', 'alice', authDir);
    let releaseAuthentication!: () => void;
    const authenticationGate = new Promise<void>((resolve) => {
      releaseAuthentication = resolve;
    });
    let authenticationStarted!: () => void;
    const started = new Promise<void>((resolve) => {
      authenticationStarted = resolve;
    });
    const adapter: AuthAdapter = {
      authenticate: vi.fn(async () => {
        authenticationStarted();
        await authenticationGate;
      }),
      isAuthenticated: vi.fn(async () => fs.existsSync(statePath)),
    };
    const browser = {
      newContext: vi.fn(async () => fakeContext(statePath)),
    } as unknown as Browser;
    const manager = new AuthManager({
      browser,
      environment: 'test',
      authDir,
      roles: {
        buyer: {
          adapter,
          accounts: [{ id: 'alice', username: 'alice', password: 'secret' }],
        },
      },
    });

    const first = manager.ensureState('buyer', 'alice');
    await started;
    await vi.advanceTimersByTimeAsync(130_000);
    const second = manager.ensureState('buyer', 'alice');
    await vi.advanceTimersByTimeAsync(1_000);

    expect(adapter.authenticate).toHaveBeenCalledOnce();

    releaseAuthentication();
    await first;
    await vi.advanceTimersByTimeAsync(1_000);
    await second;
    vi.useRealTimers();
  });

  it('does not delete a lock that has been replaced by a successor', async () => {
    const authDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-auth-'));
    const statePath = storageStatePath('test', 'buyer', 'alice', authDir);
    const lockPath = `${statePath}.lock`;
    let releaseAuthentication!: () => void;
    const authenticationGate = new Promise<void>((resolve) => {
      releaseAuthentication = resolve;
    });
    let authenticationStarted!: () => void;
    const started = new Promise<void>((resolve) => {
      authenticationStarted = resolve;
    });
    const adapter: AuthAdapter = {
      authenticate: vi.fn(async () => {
        authenticationStarted();
        await authenticationGate;
      }),
      isAuthenticated: vi.fn(async () => false),
    };
    const browser = {
      newContext: vi.fn(async () => fakeContext(statePath)),
    } as unknown as Browser;
    const manager = new AuthManager({
      browser,
      environment: 'test',
      authDir,
      roles: {
        buyer: {
          adapter,
          accounts: [{ id: 'alice', username: 'alice', password: 'secret' }],
        },
      },
    });

    const authentication = manager.ensureState('buyer', 'alice');
    await started;
    fs.writeFileSync(lockPath, JSON.stringify({ owner: 'successor' }));
    releaseAuthentication();
    await authentication;

    expect(fs.existsSync(lockPath)).toBe(true);
    fs.rmSync(lockPath, { force: true });
  });
});
