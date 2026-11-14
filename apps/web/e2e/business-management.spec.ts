import { expect, test } from '@playwright/test';

import { login } from './helpers';

test('admin can edit and soft-delete an uninvited business', async ({
  page,
}) => {
  await login(page, 'admin', '/quan-tri/doanh-nghiep');

  const row = page
    .getByRole('row')
    .filter({ hasText: 'Công ty Cổ phần Nhựa & Bao bì Tân Á' });
  await row.click();
  await page.getByRole('button', { name: 'Chỉnh sửa' }).click();
  await page.getByLabel('Tên doanh nghiệp').fill('Công ty Tân Á đã cập nhật');
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click();

  await expect(page.getByText('Đã cập nhật doanh nghiệp')).toBeVisible();
  await expect(page.getByText('Công ty Tân Á đã cập nhật')).toBeVisible();

  await page.getByText('Công ty Tân Á đã cập nhật').click();
  await page.getByRole('button', { name: 'Xóa' }).click();
  await page.getByRole('button', { name: 'Xóa doanh nghiệp' }).click();

  await expect(page.getByText('Đã xóa doanh nghiệp')).toBeVisible();
  await expect(page.getByText('Công ty Tân Á đã cập nhật')).not.toBeVisible();
});

test('viewer can inspect businesses but has no mutation actions', async ({
  page,
}) => {
  await login(page, 'viewer', '/quan-tri/doanh-nghiep');

  await expect(
    page.getByRole('link', { name: 'Thêm doanh nghiệp' }),
  ).not.toBeVisible();
  await page.getByText('Công ty TNHH Điện tử Foster (Đà Nẵng)').click();
  await expect(
    page.getByRole('button', { name: 'Chỉnh sửa' }),
  ).not.toBeVisible();
  await expect(page.getByRole('button', { name: 'Xóa' })).not.toBeVisible();
});

test('data entry can create and edit an uninvited business but cannot delete it', async ({
  page,
}) => {
  await login(page, 'data_entry', '/quan-tri/doanh-nghiep');
  await page.getByRole('link', { name: 'Thêm doanh nghiệp' }).click();
  await page.getByLabel('Tên doanh nghiệp').fill('Công ty Data Entry Flow');
  await page.getByLabel('Mã số thuế').fill('0400012999');
  await page
    .getByLabel('Email nhận thông báo & kích hoạt')
    .fill('data-entry-flow@example.com');
  await page.getByLabel('Số điện thoại liên lạc').fill('0900002999');
  await page
    .getByLabel('Địa chỉ cơ sở sản xuất')
    .fill('Khu công nghiệp Hòa Khánh');
  await page.getByRole('button', { name: 'Lưu doanh nghiệp' }).click();
  await page.waitForURL('/quan-tri/doanh-nghiep');

  const row = page.getByRole('row').filter({
    hasText: 'Công ty Data Entry Flow',
  });
  await expect(row).toContainText('Chưa kích hoạt');
  await row.click();
  await expect(page.getByRole('button', { name: 'Chỉnh sửa' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Xóa' })).not.toBeVisible();
});

test('officer can inspect businesses but has no mutation actions', async ({
  page,
}) => {
  await login(page, 'officer', '/quan-tri/doanh-nghiep');

  await expect(
    page.getByRole('link', { name: 'Thêm doanh nghiệp' }),
  ).not.toBeVisible();
  await page.getByText('Công ty TNHH Cơ khí Chính xác Minh Phát').click();
  await expect(
    page.getByRole('button', { name: 'Chỉnh sửa' }),
  ).not.toBeVisible();
  await expect(page.getByRole('button', { name: 'Xóa' })).not.toBeVisible();
});

test('business users can reach the protected shell without internal mutation actions', async ({
  page,
}) => {
  await login(page, 'business');
  await page.goto('/quan-tri/doanh-nghiep');

  await expect(page).toHaveURL(/\/quan-tri\/doanh-nghiep$/);
  await expect(
    page.getByRole('heading', { name: 'Quản lý Doanh nghiệp' }),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Thêm doanh nghiệp' }),
  ).not.toBeVisible();
});

test('admin sees the delete conflict when an uninvited business has reports', async ({
  page,
}) => {
  await login(page, 'admin', '/quan-tri/doanh-nghiep');
  await page.getByText('Công ty Cổ phần Thép Đà Nẵng - Ý').click();
  await page.getByRole('button', { name: 'Xóa' }).click();
  await page.getByRole('button', { name: 'Xóa doanh nghiệp' }).click();

  await expect(
    page.getByText(
      'Không thể xóa doanh nghiệp đã liên kết tài khoản hoặc có báo cáo.',
    ),
  ).toBeVisible();
});
