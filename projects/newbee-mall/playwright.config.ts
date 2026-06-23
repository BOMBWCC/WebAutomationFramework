import path from 'node:path';

import { createPlaywrightConfig } from '../../playwright.base.config';

export default createPlaywrightConfig({
  testDir: path.join(__dirname, 'specs'),
});
