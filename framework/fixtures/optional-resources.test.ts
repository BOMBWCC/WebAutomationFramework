import type { APIRequestContext } from '@playwright/test';
import { describe, expect, it, vi } from 'vitest';

import type { FrameworkConfig } from '../config/types';
import type { DatabaseAdapter } from '../db/types';
import type { ProjectAdapter } from '../project/project.config';
import {
  type ApiContextFactory,
  initializeApi,
  initializeDatabase,
} from './optional-resources';

const config: FrameworkConfig = {
  testEnv: 'test',
  appEnv: 'test',
  baseUrl: 'http://app.example/',
  auth: { enabled: false },
  api: { enabled: false, baseUrl: 'http://app.example/' },
  db: { enabled: false, port: 3306 },
};

describe('optional resources', () => {
  it('does not create API or DB resources while disabled', async () => {
    const createDatabase = vi.fn();
    const newContext = vi.fn();

    expect(await initializeDatabase(config, { name: 'sample', createDatabase })).toBeUndefined();
    expect(
      await initializeApi(config, { request: { newContext } } as unknown as ApiContextFactory),
    ).toBeUndefined();
    expect(createDatabase).not.toHaveBeenCalled();
    expect(newContext).not.toHaveBeenCalled();
  });

  it('connects an enabled project database adapter', async () => {
    const adapter = {
      connect: vi.fn(async () => undefined),
      query: vi.fn(),
      execute: vi.fn(),
      close: vi.fn(async () => undefined),
    } as unknown as DatabaseAdapter;
    const project: ProjectAdapter = { name: 'sample', createDatabase: () => adapter };

    const result = await initializeDatabase(
      { ...config, db: { ...config.db, enabled: true } },
      project,
    );

    expect(result).toBe(adapter);
    expect(adapter.connect).toHaveBeenCalledOnce();
  });

  it('creates an enabled API client with project headers', async () => {
    const context = { dispose: vi.fn() } as unknown as APIRequestContext;
    const newContext = vi.fn(async () => context);
    const playwright = { request: { newContext } } as unknown as ApiContextFactory;

    const result = await initializeApi(
      { ...config, api: { enabled: true, baseUrl: 'http://api.example/' } },
      playwright,
      { Authorization: 'Bearer test' },
    );

    expect(result).toBeDefined();
    expect(newContext).toHaveBeenCalledWith({ baseURL: 'http://api.example/' });
  });
});
