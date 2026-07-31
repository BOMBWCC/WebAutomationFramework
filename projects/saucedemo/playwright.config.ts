import path from 'node:path';

import { createPlaywrightConfig } from '../../playwright.base.config';
import { loadSauceDemoEnvironment } from './config';

const environment = loadSauceDemoEnvironment();

export default createPlaywrightConfig({
  testDir: path.join(__dirname, 'specs'),
  use: {
    baseURL: environment.baseUrl,
  },
});
