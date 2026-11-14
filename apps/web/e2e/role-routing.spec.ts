import { expect, test } from '@playwright/test';

import { login } from './helpers';

test('login preserves a safe next path', async ({ page }) => {
  await login(page, 'officer', '/quan-tri/ho-so');
  await expect(page).toHaveURL(/\/quan-tri\/ho-so$/);
  await expect(page.getByRole('heading', { name: 'Hồ sơ' })).toBeVisible();
});
