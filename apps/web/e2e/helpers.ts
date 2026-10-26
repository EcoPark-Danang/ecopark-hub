import type { Page } from '@playwright/test';

export const USERS = {
  admin: {
    email: 'admin@ecopark.local',
    password: 'Admin@12345',
    home: '/tong-quan',
  },
  officer: {
    email: 'officer@ecopark.local',
    password: 'Officer@12345',
    home: '/tong-quan',
  },
  viewer: {
    email: 'viewer@ecopark.local',
    password: 'Viewer@12345',
    home: '/tong-quan',
  },
  business: {
    email: 'business@ecopark.local',
    password: 'Business@12345',
    home: '/doanh-nghiep',
  },
} as const;

export type MockRole = keyof typeof USERS;

export async function login(
  page: Page,
  role: MockRole,
  next?: string,
): Promise<void> {
  const user = USERS[role];
  await page.goto(
    next ? `/dang-nhap?next=${encodeURIComponent(next)}` : '/dang-nhap',
  );
  await page.waitForTimeout(5_000);
  await page.getByLabel('Email').fill(user.email);
  await page.getByLabel('Mật khẩu').fill(user.password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await page.waitForURL((url) => url.pathname === (next ?? user.home));
}
