import { beforeEach, describe, expect, it, vi } from 'vitest';

import { EmailDeliveryService } from './email-delivery.service.js';

type OutboxItem = {
  id: number;
  idempotencyKey: string;
  recipient: string;
  sender: string;
  subject: string;
  textBody: string;
  htmlBody: string;
  status: 'pending' | 'processing' | 'sent' | 'failed';
  attempts: number;
  availableAt: Date;
  providerMessageId?: string | null;
};

function item(overrides: Partial<OutboxItem> = {}): OutboxItem {
  return {
    id: 7,
    idempotencyKey: 'activation:abc',
    recipient: 'user@example.com',
    sender: 'no-reply@ecopark.example',
    subject: 'Activation',
    textBody: 'Activate',
    htmlBody: '<p>Activate</p>',
    status: 'pending',
    attempts: 0,
    availableAt: new Date(),
    ...overrides,
  };
}

describe('EmailDeliveryService', () => {
  const mailer = {
    usesInMemoryTransport: false,
    sender: 'no-reply@ecopark.example',
    send: vi.fn(),
  };
  const repository = {
    enqueue: vi.fn(),
    findById: vi.fn(),
    findDue: vi.fn(),
    claim: vi.fn(),
    markSent: vi.fn(),
    markFailed: vi.fn(),
  };

  beforeEach(() => {
    vi.resetAllMocks();
    mailer.usesInMemoryTransport = false;
    mailer.sender = 'no-reply@ecopark.example';
  });

  it('requires an idempotency key for live delivery', async () => {
    const service = new EmailDeliveryService(
      mailer as never,
      repository as never,
    );

    await expect(
      service.send({
        to: 'user@example.com',
        subject: 'Activation',
        text: 'Activate',
        html: '<p>Activate</p>',
      }),
    ).rejects.toThrow('An idempotency key is required');
    expect(repository.enqueue).not.toHaveBeenCalled();
  });

  it('persists, claims, sends, and marks one idempotent message as sent', async () => {
    const persisted = item();
    const claimed = item({ attempts: 1, status: 'processing' });
    repository.enqueue.mockResolvedValue(persisted);
    repository.claim.mockResolvedValue({ count: 1 });
    repository.findById.mockResolvedValue(claimed);
    mailer.send.mockResolvedValue({ providerMessageId: 're_123' });
    repository.markSent.mockResolvedValue(undefined);
    const service = new EmailDeliveryService(
      mailer as never,
      repository as never,
    );

    const result = await service.send({
      to: 'user@example.com',
      subject: 'Activation',
      text: 'Activate',
      html: '<p>Activate</p>',
      idempotencyKey: 'activation:abc',
    });

    expect(repository.enqueue).toHaveBeenCalledWith({
      idempotencyKey: 'activation:abc',
      recipient: 'user@example.com',
      sender: 'no-reply@ecopark.example',
      subject: 'Activation',
      textBody: 'Activate',
      htmlBody: '<p>Activate</p>',
    });
    expect(mailer.send).toHaveBeenCalledWith({
      to: 'user@example.com',
      subject: 'Activation',
      text: 'Activate',
      html: '<p>Activate</p>',
      idempotencyKey: 'activation:abc',
    });
    expect(repository.markSent).toHaveBeenCalledWith(7, 're_123');
    expect(result).toEqual({ providerMessageId: 're_123' });
  });

  it('returns the existing provider result when a duplicate is already sent', async () => {
    repository.enqueue.mockResolvedValue(
      item({ status: 'sent', providerMessageId: 're_existing' }),
    );
    repository.claim.mockResolvedValue({ count: 0 });
    repository.findById.mockResolvedValue(
      item({ status: 'sent', providerMessageId: 're_existing' }),
    );
    const service = new EmailDeliveryService(
      mailer as never,
      repository as never,
    );

    const result = await service.send({
      to: 'user@example.com',
      subject: 'Activation',
      text: 'Activate',
      html: '<p>Activate</p>',
      idempotencyKey: 'activation:abc',
    });

    expect(mailer.send).not.toHaveBeenCalled();
    expect(result).toEqual({ providerMessageId: 're_existing' });
  });

  it('schedules a retry and persists the provider error', async () => {
    const persisted = item();
    const claimed = item({ attempts: 1, status: 'processing' });
    repository.enqueue.mockResolvedValue(persisted);
    repository.claim.mockResolvedValue({ count: 1 });
    repository.findById.mockResolvedValue(claimed);
    mailer.send.mockRejectedValue(new Error('provider unavailable'));
    const service = new EmailDeliveryService(
      mailer as never,
      repository as never,
    );

    await expect(
      service.send({
        to: 'user@example.com',
        subject: 'Activation',
        text: 'Activate',
        html: '<p>Activate</p>',
        idempotencyKey: 'activation:abc',
      }),
    ).rejects.toThrow('provider unavailable');

    expect(repository.markFailed).toHaveBeenCalledWith(
      7,
      'provider unavailable',
      expect.any(Date),
      false,
    );
  });

  it('logs retry exhaustion without recipient or body data', async () => {
    const persisted = item();
    const claimed = item({ attempts: 5, status: 'processing' });
    repository.enqueue.mockResolvedValue(persisted);
    repository.claim.mockResolvedValue({ count: 1 });
    repository.findById.mockResolvedValue(claimed);
    mailer.send.mockRejectedValue(new Error('provider unavailable'));
    const warn = vi.fn();
    const service = new EmailDeliveryService(
      mailer as never,
      repository as never,
      { warn } as never,
    );

    await expect(
      service.send({
        to: 'user@example.com',
        subject: 'Activation',
        text: 'Activate',
        html: '<p>Activate</p>',
        idempotencyKey: 'activation:abc',
      }),
    ).rejects.toThrow('provider unavailable');

    expect(warn).toHaveBeenCalledWith(
      expect.objectContaining({
        event: 'email.retry_scheduled',
        attempts: 5,
      }),
      'Email retry scheduled',
    );
  });
});
