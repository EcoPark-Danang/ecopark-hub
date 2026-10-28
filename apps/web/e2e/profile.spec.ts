import { expect, test } from '@playwright/test';

import { login } from './helpers';

test('an editable user can update their profile', async ({ page }) => {
  await login(page, 'officer');
  await page.goto('/quan-tri/ho-so');
  await page.getByLabel('Họ và tên').fill('Nguyễn Văn Kiểm tra');
  await page.getByLabel('Số điện thoại').fill('0909999999');
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(page.getByText('Đã cập nhật hồ sơ.')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Họ và tên')).toHaveValue('Nguyễn Văn Kiểm tra');
});

test('viewers see a read-only profile', async ({ page }) => {
  await login(page, 'viewer');
  await page.goto('/quan-tri/ho-so');
  await expect(page.getByText('Chỉ đọc')).toBeVisible();
  await expect(
    page.getByText('Tài khoản người xem chỉ có thể xem hồ sơ.'),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lưu thay đổi' })).toHaveCount(
    0,
  );
  await expect(page.getByRole('button', { name: 'Đổi mật khẩu' })).toHaveCount(
    0,
  );
});
