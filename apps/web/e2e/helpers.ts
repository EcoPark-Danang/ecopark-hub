import type { Page } from '@playwright/test';

export const USERS = {
  admin: {
    email: 'admin@ecopark.local',
    taxCode: null,
    password: 'Admin@12345',
    home: '/quan-tri',
  },
  officer: {
    email: 'officer@ecopark.local',
    taxCode: null,
    password: 'Officer@12345',
    home: '/quan-tri',
  },
  data_entry: {
    email: 'data-entry@ecopark.local',
    taxCode: null,
    password: 'DataEntry@12345',
    home: '/quan-tri',
  },
  viewer: {
    email: 'viewer@ecopark.local',
    taxCode: null,
    password: 'Viewer@12345',
    home: '/quan-tri',
  },
  business: {
    email: 'business@ecopark.local',
    taxCode: '0401234567',
    password: 'Business@12345',
    home: '/doanh-nghiep',
  },
  business_b: {
    email: 'business-b@ecopark.local',
    taxCode: '0401892341',
    password: 'BusinessB@12345',
    home: '/doanh-nghiep',
  },
} as const;

export type MockRole = keyof typeof USERS;

export async function login(
  page: Page,
  role: MockRole,
  next?: string,
  expectedPath?: string,
): Promise<void> {
  const user = USERS[role];
  await page.goto(
    next ? `/dang-nhap?next=${encodeURIComponent(next)}` : '/dang-nhap',
  );
  await page.waitForTimeout(5_000);
  if (user.taxCode) {
    await page.getByLabel(/^Mã số thuế/).fill(user.taxCode ?? '');
  } else {
    const staffTab = page.getByRole('tab', {
      name: 'Cán bộ quản lý',
      exact: true,
    });
    const emailInput = page.getByLabel(/^Email/);

    for (let attempt = 0; attempt < 3; attempt += 1) {
      await staffTab.click();
      if (await emailInput.isVisible()) {
        break;
      }
      await page.waitForTimeout(500);
    }

    await emailInput.fill(user.email);
  }
  await page.getByLabel(/^Mật khẩu truy cập/).fill(user.password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await page.waitForURL(
    (url) => url.pathname === (expectedPath ?? next ?? user.home),
    {
      waitUntil: 'commit',
    },
  );
}
