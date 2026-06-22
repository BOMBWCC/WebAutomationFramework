import { describe, expect, it } from 'vitest';

import { MysqlAdapter } from '../../framework/db/mysql.adapter';
import { createNewbeeMallProject } from './project.config';

const projectEnv = {
  MALL_BASE_URL: 'http://mall.example/',
  ADMIN_BASE_URL: 'http://mall.example/admin',
  MALL_USERNAME: 'buyer',
  MALL_PASSWORD: 'buyer-secret',
  ADMIN_USERNAME: 'admin',
  ADMIN_PASSWORD: 'admin-secret',
};

describe('newbee-mall project adapter', () => {
  it('declares buyer and admin roles', () => {
    const project = createNewbeeMallProject(projectEnv);

    expect(Object.keys(project.roles ?? {})).toEqual(['buyer', 'admin']);
    expect(project.roles?.buyer.accounts[0].username).toBe('buyer');
    expect(project.roles?.admin.accounts[0].username).toBe('admin');
  });

  it('creates the shared MySQL adapter from framework configuration', () => {
    const project = createNewbeeMallProject(projectEnv);
    const adapter = project.createDatabase?.({
      testEnv: 'test',
      appEnv: 'test',
      baseUrl: 'http://mall.example/',
      auth: { enabled: true },
      api: { enabled: false, baseUrl: 'http://mall.example/' },
      db: {
        enabled: true,
        host: 'localhost',
        port: 3306,
        user: 'root',
        password: 'secret',
        database: 'mall',
      },
    });

    expect(adapter).toBeInstanceOf(MysqlAdapter);
  });
});
