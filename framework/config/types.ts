export type TestEnvironment = 'dev' | 'test' | 'staging';

export interface FrameworkConfig {
  testEnv: TestEnvironment;
  appEnv: string;
  baseUrl: string;
  auth: {
    enabled: boolean;
  };
  api: {
    enabled: boolean;
    baseUrl: string;
  };
  db: {
    enabled: boolean;
    host?: string;
    port: number;
    user?: string;
    password?: string;
    database?: string;
  };
}
