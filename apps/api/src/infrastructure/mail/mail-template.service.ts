import { readFileSync } from 'node:fs';

import { Injectable } from '@nestjs/common';

export type WelcomeTemplateInput = {
  name?: string | undefined;
  activationUrl: string;
  expiresInHours: number;
};

export type PasswordResetTemplateInput = {
  name?: string | undefined;
  resetUrl: string;
  expiresInMinutes: number;
};

export type RenderedMailTemplate = {
  html: string;
  text: string;
};

type TemplateValues = Record<string, string | number>;

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderHtml(template: string, values: TemplateValues): string {
  return template.replace(/{{\s*([a-zA-Z][a-zA-Z0-9]*)\s*}}/g, (_, key) => {
    const value = values[key];
    if (value === undefined) {
      throw new Error(`Missing email template value: ${key}`);
    }
    return escapeHtml(String(value));
  });
}

function loadTemplate(name: 'welcome' | 'reset-password'): string {
  return readFileSync(
    new URL(`./templates/${name}.hbs`, import.meta.url),
    'utf8',
  );
}

@Injectable()
export class MailTemplateService {
  renderWelcome(input: WelcomeTemplateInput): RenderedMailTemplate {
    const name = input.name?.trim() || 'bạn';
    const values = {
      name,
      activationUrl: input.activationUrl,
      expiresInHours: input.expiresInHours,
    };

    return {
      html: renderHtml(loadTemplate('welcome'), values),
      text: [
        `Xin chào ${name},`,
        '',
        'Chào mừng bạn đến với Ecopark Hub.',
        'Vui lòng mở liên kết dưới đây để kích hoạt tài khoản:',
        input.activationUrl,
        '',
        `Liên kết có hiệu lực trong ${input.expiresInHours} giờ.`,
        'Nếu bạn không thực hiện yêu cầu này, hãy bỏ qua email này.',
        '',
        'Ecopark Hub',
      ].join('\n'),
    };
  }

  renderPasswordReset(input: PasswordResetTemplateInput): RenderedMailTemplate {
    const name = input.name?.trim() || 'bạn';
    const values = {
      name,
      resetUrl: input.resetUrl,
      expiresInMinutes: input.expiresInMinutes,
    };

    return {
      html: renderHtml(loadTemplate('reset-password'), values),
      text: [
        `Xin chào ${name},`,
        '',
        'Chúng tôi đã nhận được yêu cầu đặt lại mật khẩu Ecopark Hub.',
        'Mở liên kết dưới đây để đặt lại mật khẩu:',
        input.resetUrl,
        '',
        `Liên kết có hiệu lực trong ${input.expiresInMinutes} phút.`,
        'Nếu bạn không yêu cầu thao tác này, hãy bỏ qua email này.',
        '',
        'Ecopark Hub',
      ].join('\n'),
    };
  }
}
