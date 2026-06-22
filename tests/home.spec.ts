import { HomeFlow } from '../flows/home.flow';
import { expect, test } from '../framework/fixtures/test';

test('@smoke template user can open the documentation section', async ({ page }) => {
  const flow = new HomeFlow(page);

  await flow.openDocumentation();

  await expect(page).toHaveURL(/#docs$/);
});
