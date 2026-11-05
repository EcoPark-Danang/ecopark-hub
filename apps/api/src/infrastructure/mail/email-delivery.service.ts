import { Inject, Injectable, Optional } from '@nestjs/common';
import type { OnModuleDestroy, OnModuleInit } from '@nestjs/common';

import { ApplicationLogger } from '@infrastructure/logger/application.logger.js';

import { EmailOutboxRepository } from './email-outbox.repository.js';
import { type MailMessage, type MailSendResult, Mailer } from './mailer.js';

const BATCH_SIZE = 20;
const MAX_ATTEMPTS = 5;
const RETRY_BASE_MS = 30_000;

@Injectable()
export class EmailDeliveryService implements OnModuleInit, OnModuleDestroy {
  private retryTimer: ReturnType<typeof setInterval> | undefined;

  constructor(
    @Inject(Mailer) private readonly mailer: Mailer,
    @Inject(EmailOutboxRepository)
    private readonly repository: EmailOutboxRepository,
    @Optional()
    @Inject(ApplicationLogger)
    private readonly logger?: Pick<ApplicationLogger, 'warn'>,
  ) {}

  get usesInMemoryTransport(): boolean {
    return this.mailer.usesInMemoryTransport;
  }

  async send(message: MailMessage): Promise<MailSendResult> {
    if (this.mailer.usesInMemoryTransport) {
      return this.mailer.send(message);
    }

    if (!message.idempotencyKey) {
      throw new Error(
        'An idempotency key is required for live email delivery.',
      );
    }

    const item = await this.repository.enqueue({
      idempotencyKey: message.idempotencyKey,
      recipient: message.to,
      sender: this.mailer.sender,
      subject: message.subject,
      textBody: message.text,
      htmlBody: message.html,
    });
    return this.dispatch(item.id);
  }

  async processDue(): Promise<void> {
    if (this.mailer.usesInMemoryTransport) return;
    const items = await this.repository.findDue(BATCH_SIZE);
    for (const item of items) {
      try {
        await this.dispatch(item.id);
      } catch {
        // The item is persisted as pending/failed; the next interval retries it.
      }
    }
  }

  async onModuleInit(): Promise<void> {
    if (this.mailer.usesInMemoryTransport) return;
    this.retryTimer = setInterval(() => {
      void this.processDue();
    }, RETRY_BASE_MS);
    this.retryTimer.unref?.();
  }

  onModuleDestroy(): void {
    if (this.retryTimer) clearInterval(this.retryTimer);
  }

  private async dispatch(id: number): Promise<MailSendResult> {
    const claim = await this.repository.claim(id);
    if (claim.count !== 1) {
      const current = await this.repository.findById(id);
      if (current?.status === 'sent') {
        return current.providerMessageId
          ? { providerMessageId: current.providerMessageId }
          : {};
      }
      throw new Error('Email outbox item is already being processed.');
    }

    const item = await this.repository.findById(id);
    if (!item) throw new Error('Email outbox item was not found.');

    try {
      const result = await this.mailer.send({
        to: item.recipient,
        subject: item.subject,
        text: item.textBody,
        html: item.htmlBody,
        idempotencyKey: item.idempotencyKey,
      });
      await this.repository.markSent(id, result.providerMessageId);
      return result;
    } catch (error) {
      const attempts = item.attempts;
      const retryAt = new Date(
        Date.now() + RETRY_BASE_MS * 2 ** Math.max(0, attempts - 1),
      );
      await this.repository.markFailed(
        id,
        error instanceof Error ? error.message : 'Unknown email delivery error',
        retryAt,
        attempts >= MAX_ATTEMPTS,
      );
      const exhausted = attempts >= MAX_ATTEMPTS;
      const eventProperties = {
        provider: 'resend',
        attempts,
        retryAt: retryAt.toISOString(),
        idempotencyKey: item.idempotencyKey,
      };
      this.logger?.warn(
        {
          event: 'email.retry_scheduled',
          exhausted,
          ...eventProperties,
        },
        'Email retry scheduled',
      );
      throw error;
    }
  }
}
