import type { NewbeeMallEnvironment } from '../config';

export function users(env: NewbeeMallEnvironment) {
  return {
    mallUser: { loginName: env.mallUsername, password: env.mallPassword },
    adminUser: { loginName: env.adminUsername, password: env.adminPassword },
  };
}
