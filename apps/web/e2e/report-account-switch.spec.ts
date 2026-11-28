import { expect, test } from '@playwright/test';

import { login } from './helpers';

test('refreshes report setup when switching business accounts', async ({
  page,
}) => {
  await login(page, 'business');
  await page.goto('/doanh-nghiep/bao-cao/nop-bao-cao');
  await expect(
    page.getByText('Công ty TNHH Cơ khí Chính xác Minh Phát'),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Mở menu người dùng' }).click();
  await page.getByRole('menuitem', { name: 'Đăng xuất' }).click();
  await expect(page).toHaveURL(/\/dang-nhap$/);

  await login(page, 'business_b');
  await page.goto('/doanh-nghiep/bao-cao/nop-bao-cao');

  await expect(
    page.getByText('Công ty Cổ phần Nhựa & Bao bì Tân Á'),
  ).toBeVisible();
  await expect(
    page.getByText('Công ty TNHH Cơ khí Chính xác Minh Phát'),
  ).not.toBeVisible();

  const draftRequest = page.waitForRequest(
    (request) =>
      request.url().endsWith('/api/reports/drafts') &&
      request.method() === 'POST',
  );
  await page.getByRole('button', { name: 'Bắt Đầu Tạo Báo Cáo' }).click();

  const request = await draftRequest;
  expect(request.postDataJSON()).toEqual({ periodId: 202 });
});
