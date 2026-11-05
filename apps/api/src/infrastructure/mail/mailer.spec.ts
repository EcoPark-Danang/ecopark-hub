import { Resend } from 'resend';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Mailer } from './mailer.js';

vi.mock('resend', () => ({
  Resend: vi.fn(),
}));

const resendSend = vi.fn();

function config(values: Record<string, string | undefined>) {
  return {
    get: (key: string) => values[key],
  } as never;
}

describe('Mailer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(Resend).mockImplementation(
      class {
        emails = { send: resendSend };
      } as never,
    );
  });

  it('keeps test delivery in memory without contacting Resend', async () => {
    const mailer = new Mailer(config({ NODE_ENV: 'test' }));

    await mailer.send({
      to: 'user@example.com',
      subject: 'Test',
      text: 'Test',
      html: '<p>Test</p>',
    });

    expect(mailer.outbox).toHaveLength(1);
    expect(Resend).not.toHaveBeenCalled();
  });

  it('uses Resend only when the explicit transport is selected', async () => {
    resendSend.mockResolvedValue({ data: { id: 're_123' }, error: null });
    const mailer = new Mailer(
      config({
        NODE_ENV: 'development',
        MAIL_TRANSPORT: 'resend',
        RESEND_API_KEY: 're_test_key',
        RESEND_FROM: 'no-reply@ecopark.example',
      }),
    );

    const result = await mailer.send({
      to: 'user@example.com',
      subject: 'Activation',
      text: 'Activate',
      html: '<p>Activate</p>',
      idempotencyKey: 'activation:abc',
    });

    expect(Resend).toHaveBeenCalledWith('re_test_key');
    expect(resendSend).toHaveBeenCalledWith(
      {
        from: 'no-reply@ecopark.example',
        to: 'user@example.com',
        subject: 'Activation',
        text: 'Activate',
        html: '<p>Activate</p>',
      },
      { idempotencyKey: 'activation:abc' },
    );
    expect(result).toEqual({ providerMessageId: 're_123' });
  });

  it('surfaces provider failures without logging secrets', async () => {
    resendSend.mockResolvedValue({
      data: null,
      error: { message: 'invalid_from_address' },
    });
    const mailer = new Mailer(
      config({
        NODE_ENV: 'development',
        MAIL_TRANSPORT: 'resend',
        RESEND_API_KEY: 're_test_key',
        RESEND_FROM: 'no-reply@ecopark.example',
      }),
    );

    await expect(
      mailer.send({
        to: 'user@example.com',
        subject: 'Failure',
        text: 'Failure',
        html: '<p>Failure</p>',
        idempotencyKey: 'activation:failure',
      }),
    ).rejects.toThrow('Resend delivery failed: invalid_from_address');
  });

  it('logs a safe dependency failure without recipient or provider key', async () => {
    resendSend.mockResolvedValue({
      data: null,
      error: { message: 'invalid_from_address' },
    });
    const warn = vi.fn();
    const mailer = new Mailer(
      config({
        NODE_ENV: 'development',
        MAIL_TRANSPORT: 'resend',
        RESEND_API_KEY: 're_test_key',
        RESEND_FROM: 'no-reply@ecopark.example',
      }),
      { warn } as never,
    );

    await expect(
      mailer.send({
        to: 'user@example.com',
        subject: 'Failure',
        text: 'Failure',
        html: '<p>Failure</p>',
        idempotencyKey: 'activation:failure',
      }),
    ).rejects.toThrow();

    expect(warn).toHaveBeenCalledWith(
      expect.objectContaining({ event: 'email.delivery_failed' }),
      'Email delivery failed',
    );
  });
});
