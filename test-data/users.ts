import { env } from '../config/env';

export const users = {
  mallUser: {
    loginName: env.mallUser.username,
    password: env.mallUser.password,
  },
  adminUser: {
    loginName: env.admin.username,
    password: env.admin.password,
  },
};
