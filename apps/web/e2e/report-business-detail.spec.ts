import { expect, test } from '@playwright/test';

import { login } from './helpers';

test('prefills report step 1 from the business profile', async ({ page }) => {
  await login(page, 'business');
  await page.goto('/doanh-nghiep/bao-cao/nop-bao-cao');

  await page.getByRole('button', { name: 'Bắt Đầu Tạo Báo Cáo' }).click();
  await page.waitForURL(
    /\/doanh-nghiep\/bao-cao\/nop-bao-cao\/1\?reportId=501/,
  );

  await expect(page.getByLabel('Tên Đơn vị / Doanh nghiệp (DN)')).toHaveValue(
    'Công ty TNHH Cơ khí Chính xác Minh Phát',
  );
  await expect(page.getByLabel('Mã số thuế / Mã số doanh nghiệp')).toHaveValue(
    '0401234567',
  );
  await expect(
    page.getByLabel('Địa chỉ trụ sở / nhà xưởng trong KCN'),
  ).toHaveValue(/Khu công nghiệp Hòa Khánh/);
  await expect(
    page.getByRole('combobox', { name: 'Khu công nghiệp trực thuộc' }),
  ).toBeDisabled();
  await expect(
    page.getByLabel('Họ và tên người cung cấp thông tin'),
  ).toBeEditable();

  await page.screenshot({
    path: 'output/playwright/business-detail-step1.png',
    fullPage: true,
  });
});
