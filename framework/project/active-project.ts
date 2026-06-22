import path from 'node:path';

import type { ProjectAdapter } from './project.config';

export function loadActiveProject(projectPath = process.env.PROJECT_CONFIG): ProjectAdapter {
  if (!projectPath) {
    return { name: 'minimal' };
  }

  const resolvedPath = path.resolve(projectPath);
  // Project configuration is loaded at Playwright startup, before test workers are created.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const loaded = require(resolvedPath) as { default?: unknown } | ProjectAdapter;
  const candidate = 'default' in loaded && loaded.default ? loaded.default : loaded;
  if (!candidate || typeof candidate !== 'object' || typeof (candidate as ProjectAdapter).name !== 'string') {
    throw new Error(`PROJECT_CONFIG does not export a valid project adapter: ${resolvedPath}`);
  }
  return candidate as ProjectAdapter;
}
