import { expect, test } from '@playwright/test';

import { login } from './helpers';

test('business users are redirected away from the internal dashboard', async ({
  page,
}) => {
  await login(page, 'business');
  await page.goto('/quan-tri');
  await expect(page).toHaveURL(/\/doanh-nghiep$/);
});

test('internal users are redirected away from the business portal', async ({
  page,
}) => {
  await login(page, 'admin');
  await page.goto('/doanh-nghiep');
  await expect(page).toHaveURL(/\/quan-tri$/);
});

test('login preserves a safe next path', async ({ page }) => {
  await login(page, 'officer', '/quan-tri/ho-so');
  await expect(page).toHaveURL(/\/quan-tri\/ho-so$/);
  await expect(page.getByRole('heading', { name: 'Hồ sơ' })).toBeVisible();
});
