import type { ProjectAdapter } from '../../framework/project/project.config';
import { SauceDemoAuthAdapter } from './auth.adapter';
import { loadSauceDemoEnvironment } from './config';

type ProjectEnvironmentSource = Record<string, string | undefined>;

export function createSauceDemoProject(source: ProjectEnvironmentSource): ProjectAdapter {
  const required = [
    'SAUCEDEMO_BASE_URL',
    'SAUCEDEMO_USERNAME',
    'SAUCEDEMO_PASSWORD',
  ] as const;
  const missing = required.filter((key) => !source[key]);
  if (missing.length > 0) {
    throw new Error(`Missing SauceDemo configuration: ${missing.join(', ')}`);
  }

  return {
    name: 'saucedemo',
    roles: {
      shopper: {
        adapter: new SauceDemoAuthAdapter(new URL(source.SAUCEDEMO_BASE_URL!).toString()),
        accounts: [
          {
            id: 'default-shopper',
            username: source.SAUCEDEMO_USERNAME!,
            password: source.SAUCEDEMO_PASSWORD!,
          },
        ],
      },
    },
    sensitiveKeys: ['SAUCEDEMO_PASSWORD'],
  };
}

const project: ProjectAdapter = {
  name: 'saucedemo',
  get roles() {
    const environment = loadSauceDemoEnvironment();
    return createSauceDemoProject({
      SAUCEDEMO_BASE_URL: environment.baseUrl,
      SAUCEDEMO_USERNAME: environment.username,
      SAUCEDEMO_PASSWORD: environment.password,
    }).roles;
  },
  sensitiveKeys: ['SAUCEDEMO_PASSWORD'],
};

export default project;
