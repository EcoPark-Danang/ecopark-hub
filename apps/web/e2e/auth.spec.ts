import { expect, test } from '@playwright/test';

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

test('self-registration is no longer available', async ({ page }) => {
  await page.goto('/dang-ky');
  await expect(page).toHaveURL(/\/dang-nhap$/);
});
