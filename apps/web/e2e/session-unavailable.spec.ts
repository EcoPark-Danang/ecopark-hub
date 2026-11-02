import { expect, test } from '@playwright/test';

test('a throttled session API shows a manual retry state without reloading', async ({
  context,
  page,
}, testInfo) => {
  const baseURL = testInfo.project.use.baseURL;

  if (!baseURL) {
    throw new Error('Playwright baseURL is required for auth E2E tests.');
  }

  const appURL = new URL(baseURL);

  await context.addCookies([
    {
      name: 'ecopark_access',
      value: 'throttled-token',
      domain: appURL.hostname,
      path: '/',
    },
    {
      name: 'ecopark_refresh',
      value: 'refresh-token',
      domain: appURL.hostname,
      path: '/',
    },
  ]);

  let documentRequests = 0;
  page.on('request', (request) => {
    if (request.resourceType() === 'document') {
      documentRequests += 1;
    }
  });

  await page.goto('/quan-tri/doanh-nghiep');

  await expect(page.getByText('Hệ thống đang bận')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Thử lại' })).toBeVisible();
  await expect(page).toHaveURL(/\/quan-tri\/doanh-nghiep$/);

  await page.waitForTimeout(3_000);

  expect(documentRequests).toBe(1);
});
