import type { FullConfig } from '@playwright/test';

import type { RoleConfig } from '../auth/types';
import type { FrameworkConfig } from '../config/types';
import type { DatabaseAdapter } from '../db/types';

export interface ProjectAdapter {
  name: string;
  roles?: Record<string, RoleConfig>;
  apiHeaders?: Record<string, string>;
  sensitiveKeys?: string[];
  createDatabase?: (config: FrameworkConfig) => DatabaseAdapter;
  setup?: (config: FrameworkConfig, fullConfig: FullConfig) => Promise<void>;
  teardown?: (config: FrameworkConfig) => Promise<void>;
}
