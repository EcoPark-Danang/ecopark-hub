import { type Page, expect, test } from '@playwright/test';

import { USERS, login } from './helpers';
import type { MockRole } from './helpers';

test('unauthenticated visitor is redirected to login', async ({ page }) => {
  await page.goto('/quan-tri');
  await expect(page).toHaveURL(/\/dang-nhap\?next=%2Fquan-tri/);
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
  await page.goto('/quan-tri');
  await expect(page).toHaveURL(/\/dang-nhap\?next=%2Fquan-tri/);
});

test('shows the canonical message for invalid login credentials', async ({
  page,
}) => {
  await page.goto('/dang-nhap');
  await page.getByLabel(/^Mã số thuế/).fill('0401234567');
  await page.getByLabel(/^Mật khẩu truy cập/).fill('wrong-password');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();

  await expect(page.getByText('Email hoặc mật khẩu không đúng.')).toBeVisible();
});

test('shows the network message when login is unavailable', async ({
  page,
}) => {
  await page.route('**/api/auth/login', (route) => route.abort());
  await page.goto('/dang-nhap');
  await page.getByLabel(/^Mã số thuế/).fill('0401234567');
  await page.getByLabel(/^Mật khẩu truy cập/).fill('password');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();

  await expect(
    page.getByText('Không thể kết nối tới máy chủ. Kiểm tra mạng và thử lại.'),
  ).toBeVisible();
});

test('keeps the selected staff account type across password recovery', async ({
  page,
}) => {
  await page.goto('/dang-nhap');

  await page.getByRole('tab', { name: 'Cán bộ quản lý', exact: true }).click();
  await expect(visibleAuthForm(page).getByLabel(/^Email/)).toBeVisible();

  await page.getByRole('link', { name: 'Quên mật khẩu' }).click();
  await expect(page).toHaveURL(/\/quen-mat-khau$/);
  await expect(
    page.getByRole('tab', { name: 'Cán bộ quản lý', exact: true }),
  ).toHaveAttribute('data-state', 'active');
  await expect(visibleAuthForm(page).getByLabel(/^Email/)).toBeVisible();

  await page.getByRole('link', { name: 'Quay lại Đăng nhập' }).click();
  await expect(page).toHaveURL(/\/dang-nhap$/);
  await expect(
    page.getByRole('tab', { name: 'Cán bộ quản lý', exact: true }),
  ).toHaveAttribute('data-state', 'active');
  await expect(visibleAuthForm(page).getByLabel(/^Email/)).toBeVisible();
});

function visibleAuthForm(page: Page) {
  return page.locator('form:visible');
}
