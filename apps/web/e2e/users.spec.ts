import { expect, test } from '@playwright/test';

import { login } from './helpers';

test('admin can inspect and edit a managed user from the table', async ({
  page,
}) => {
  await login(page, 'admin', '/quan-tri/nguoi-dung');

  await page.getByText('Nguyễn Văn Kiểm', { exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Thông tin tài khoản');
  await page.getByRole('button', { name: 'Chỉnh sửa' }).click();

  await page.getByLabel('Họ và tên').fill('Nguyễn Văn Kiểm đã sửa');
  await page.getByLabel('Số điện thoại').fill('0909999999');
  await page.getByRole('combobox', { name: 'Vai trò', exact: true }).click();
  await page.getByRole('option', { name: 'Người xem', exact: true }).click();
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click();

  await expect(
    page.getByText('Nguyễn Văn Kiểm đã sửa', { exact: true }),
  ).toBeVisible();
  await expect(page.getByText('Đã cập nhật người dùng')).toBeVisible();

  await page.getByText('Nguyễn Văn Kiểm đã sửa', { exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Người xem');
});

test('protected user management stays authenticated and admin controls work after admin login', async ({
  page,
}) => {
  await login(page, 'officer');
  await page.goto('/quan-tri/nguoi-dung');
  await expect(page).toHaveURL(/\/quan-tri\/nguoi-dung$/);

  await page.context().clearCookies();
  await login(page, 'admin', '/quan-tri/nguoi-dung');
  await page
    .getByRole('row')
    .filter({ hasText: 'admin@ecopark.local' })
    .click();
  await page.getByRole('button', { name: 'Chỉnh sửa' }).click();
  await expect(page.getByLabel('Vai trò', { exact: true })).toBeDisabled();
  await expect(
    page.getByRole('button', { name: /Vô hiệu hóa/ }),
  ).not.toBeVisible();
});

test('admin can enable a disabled account', async ({ page }) => {
  await login(page, 'admin', '/quan-tri/nguoi-dung');

  await page.getByText('Tài khoản đã vô hiệu hóa', { exact: true }).click();
  await page.getByRole('button', { name: 'Kích hoạt lại' }).click();
  await page.getByRole('button', { name: 'Xác nhận kích hoạt lại' }).click();

  await expect(page.getByText('Đã kích hoạt lại tài khoản')).toBeVisible();
  await expect(
    page.getByRole('row').filter({ hasText: 'disabled@ecopark.local' }),
  ).toContainText('Đang hoạt động');
});
