import type { FrameworkConfig } from '../../framework/config/types';
import { MysqlAdapter } from '../../framework/db/mysql.adapter';
import type { ProjectAdapter } from '../../framework/project/project.config';
import { AdminAuthAdapter, MallAuthAdapter } from './auth.adapters';
import { loadNewbeeMallEnvironment } from './config';

type ProjectEnvironmentSource = Record<string, string | undefined>;

export function createNewbeeMallProject(source: ProjectEnvironmentSource): ProjectAdapter {
  const required = [
    'MALL_BASE_URL',
    'ADMIN_BASE_URL',
    'MALL_USERNAME',
    'MALL_PASSWORD',
    'ADMIN_USERNAME',
    'ADMIN_PASSWORD',
  ] as const;
  const missing = required.filter((key) => !source[key]);
  if (missing.length > 0) {
    throw new Error(`Missing newbee-mall configuration: ${missing.join(', ')}`);
  }

  return {
    name: 'newbee-mall',
    roles: {
      buyer: {
        adapter: new MallAuthAdapter(source.MALL_BASE_URL!),
        accounts: [
          { id: 'default-buyer', username: source.MALL_USERNAME!, password: source.MALL_PASSWORD! },
        ],
      },
      admin: {
        adapter: new AdminAuthAdapter(source.ADMIN_BASE_URL!),
        accounts: [
          { id: 'default-admin', username: source.ADMIN_USERNAME!, password: source.ADMIN_PASSWORD! },
        ],
      },
    },
    createDatabase: (config: FrameworkConfig) => new MysqlAdapter(config.db, config.appEnv),
    sensitiveKeys: ['MALL_PASSWORD', 'ADMIN_PASSWORD'],
  };
}

const project: ProjectAdapter = {
  name: 'newbee-mall',
  get roles() {
    const environment = loadNewbeeMallEnvironment();
    return createNewbeeMallProject({
      MALL_BASE_URL: environment.mallBaseUrl,
      ADMIN_BASE_URL: environment.adminBaseUrl,
      MALL_USERNAME: environment.mallUsername,
      MALL_PASSWORD: environment.mallPassword,
      ADMIN_USERNAME: environment.adminUsername,
      ADMIN_PASSWORD: environment.adminPassword,
    }).roles;
  },
  createDatabase: (config) => new MysqlAdapter(config.db, config.appEnv),
  sensitiveKeys: ['MALL_PASSWORD', 'ADMIN_PASSWORD'],
};

export default project;
