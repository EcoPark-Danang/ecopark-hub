import { describe, expect, it } from 'vitest';

import { MailTemplateService } from './mail-template.service.js';

describe('MailTemplateService', () => {
  const service = new MailTemplateService();

  it('renders an escaped welcome email with activation details', () => {
    const result = service.renderWelcome({
      name: '<Admin>',
      activationUrl: 'https://hub.ecopark.test/kich-hoat?token=a&next=1',
      expiresInHours: 240,
    });

    expect(result.html).toContain('&lt;Admin&gt;');
    expect(result.html).toContain('Kích hoạt tài khoản');
    expect(result.html).toContain('240 giờ');
    expect(result.html).toContain(
      'https://hub.ecopark.test/kich-hoat?token=a&amp;next=1',
    );
    expect(result.text).toContain(
      'https://hub.ecopark.test/kich-hoat?token=a&next=1',
    );
    expect(result.text).toContain('240 giờ');
    expect(result.text).not.toContain('<html>');
  });

  it('uses a neutral greeting when the reset recipient name is absent', () => {
    const result = service.renderPasswordReset({
      resetUrl: 'https://hub.ecopark.test/dat-lai-mat-khau?token=secret',
      expiresInMinutes: 60,
    });

    expect(result.html).toMatch(/Xin chào\s+bạn,/);
    expect(result.html).not.toContain('undefined');
    expect(result.html).toContain('Đặt lại mật khẩu');
    expect(result.html).toContain('60 phút');
    expect(result.text).toContain(
      'https://hub.ecopark.test/dat-lai-mat-khau?token=secret',
    );
  });
});
