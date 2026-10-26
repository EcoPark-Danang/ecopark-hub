import { expect, test } from '@playwright/test';

import { USERS, login } from './helpers';
import type { MockRole } from './helpers';

test('unauthenticated visitor is redirected to login', async ({ page }) => {
  await page.goto('/tong-quan');
  await expect(page).toHaveURL(/\/dang-nhap\?next=%2Ftong-quan/);
  await expect(page.getByRole('heading', { name: 'Đăng nhập' })).toBeVisible();
});

for (const [role, user] of Object.entries(USERS)) {
  test(`${role} lands on ${user.home}`, async ({ page }) => {
    await login(page, role as MockRole);
    await expect(page).toHaveURL(new RegExp(`${user.home}$`));
  });
}

test('logout returns to login and blocks protected routes again', async ({
  page,
}) => {
  await login(page, 'admin');
  await page.getByRole('button', { name: 'Mở menu người dùng' }).click();
  await page.getByRole('menuitem', { name: 'Đăng xuất' }).click();
  await expect(page).toHaveURL(/\/dang-nhap$/);
  await page.goto('/tong-quan');
  await expect(page).toHaveURL(/\/dang-nhap\?next=%2Ftong-quan/);
});

test('business registration shows the pending notice', async ({ page }) => {
  await page.goto('/dang-ky');
  await page.waitForTimeout(5_000);
  await page.getByLabel('Tên doanh nghiệp').fill('Công ty TNHH Minh Phát');
  await page.getByLabel('Mã số thuế').fill('0401234567');
  await page.getByLabel('Khu công nghiệp').selectOption('1');
  await page.getByLabel('Người liên hệ').fill('Nguyễn Minh');
  await page.getByLabel('Email').fill('contact@minhphat.vn');
  await page.getByLabel('Số điện thoại').fill('0901234567');
  await page.getByLabel('Mật khẩu').fill('Business@12345');
  await page.getByRole('button', { name: 'Gửi đăng ký' }).click();
  await expect(
    page.getByText(/đang chờ quản trị viên phê duyệt/i),
  ).toBeVisible();
});

test('staff registration shows the pending notice', async ({ page }) => {
  await page.goto('/dang-ky');
  await page.waitForTimeout(5_000);
  await page.getByRole('tab', { name: 'Cán bộ quản lý' }).click();
  await page.getByLabel('Họ và tên').fill('Nguyễn Văn Kiểm');
  await page.getByLabel('Email').fill('officer.new@ecopark.local');
  await page.getByLabel('Số điện thoại').fill('0902345678');
  await page.getByLabel('Khu công nghiệp').selectOption('1');
  await page.getByLabel('Mật khẩu').fill('Officer@12345');
  await page.getByRole('button', { name: 'Gửi đăng ký' }).click();
  await expect(
    page.getByText(/đang chờ quản trị viên phê duyệt/i),
  ).toBeVisible();
});
