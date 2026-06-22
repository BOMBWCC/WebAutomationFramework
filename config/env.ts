import dotenv from 'dotenv';

dotenv.config({ path: '.env.test' });

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`缺少环境变量: ${name}`);
  }
  return value;
}

export const env = {
  appEnv: process.env.APP_ENV || 'test',

  baseUrl: required('BASE_URL'),
  mallBaseUrl: required('MALL_BASE_URL'),
  adminBaseUrl: required('ADMIN_BASE_URL'),

  db: {
    host: required('DB_HOST'),
    port: Number(process.env.DB_PORT || 3306),
    user: required('DB_USER'),
    password: required('DB_PASSWORD'),
    database: required('DB_NAME'),
  },

  admin: {
    username: required('ADMIN_USERNAME'),
    password: required('ADMIN_PASSWORD'),
  },

  mallUser: {
    username: required('MALL_USERNAME'),
    password: required('MALL_PASSWORD'),
  },
};
