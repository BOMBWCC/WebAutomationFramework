import { loadConfig } from './config/load-config';
import { loadActiveProject } from './project/active-project';

export default async function globalTeardown(): Promise<void> {
  const config = loadConfig();
  const project = loadActiveProject();
  await project.teardown?.(config);
}
