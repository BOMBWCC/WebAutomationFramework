import path from 'node:path';

import { createPlaywrightConfig } from '../../playwright.base.config';

export default createPlaywrightConfig({
  testDir: path.join(__dirname, '../../tests'),
  webServer: {
    command: `tsx ${path.join(__dirname, 'server.ts')}`,
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: true,
  },
});
