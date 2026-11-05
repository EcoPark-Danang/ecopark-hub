import { createHash } from 'node:crypto';

import { Inject, Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { Resend } from 'resend';

import { ApplicationLogger } from '@infrastructure/logger/application.logger.js';

export type MailMessage = {
  to: string;
  subject: string;
  text: string;
  html: string;
  idempotencyKey?: string;
};

export type MailSendResult = {
  providerMessageId?: string;
};

export function mailIdempotencyKey(scope: string, token: string): string {
  return `${scope}:${createHash('sha256').update(token).digest('hex')}`;
}

@Injectable()
export class Mailer {
  readonly outbox: MailMessage[] = [];

  private readonly useInMemoryTransport: boolean;
  private readonly resend: Resend | null;
  private readonly from: string;

  constructor(
    @Inject(ConfigService) config: ConfigService,
    @Optional()
    @Inject(ApplicationLogger)
    private readonly logger?: Pick<ApplicationLogger, 'info' | 'warn'>,
  ) {
    const environment = config.get<string>('NODE_ENV') ?? 'development';
    const transport = config.get<string>('MAIL_TRANSPORT') ?? 'in-memory';
    const apiKey = config.get<string>('RESEND_API_KEY');
    this.useInMemoryTransport =
      environment === 'test' || transport === 'in-memory';
    this.resend = transport === 'resend' && apiKey ? new Resend(apiKey) : null;
    this.from = config.get<string>('RESEND_FROM') ?? 'onboarding@resend.dev';
  }

  get usesInMemoryTransport(): boolean {
    return this.useInMemoryTransport;
  }

  get sender(): string {
    return this.from;
  }

  async send(message: MailMessage): Promise<MailSendResult> {
    if (this.useInMemoryTransport) {
      this.outbox.push(message);
      return {};
    }

    if (!this.resend) {
      throw new Error('Resend mail transport is not configured.');
    }

    const { data, error } = await this.resend.emails.send(
      {
        from: this.from,
        to: message.to,
        subject: message.subject,
        text: message.text,
        html: message.html,
      },
      message.idempotencyKey
        ? { idempotencyKey: message.idempotencyKey }
        : undefined,
    );
    if (error) {
      this.logger?.warn(
        {
          event: 'email.delivery_failed',
          idempotencyKey: message.idempotencyKey,
          provider: 'resend',
          error: error.message,
        },
        'Email delivery failed',
      );
      throw new Error(`Resend delivery failed: ${error.message}`);
    }
    this.logger?.info(
      {
        event: 'email.sent',
        idempotencyKey: message.idempotencyKey,
        provider: 'resend',
        providerMessageId: data?.id,
      },
      'Email sent',
    );
    return { providerMessageId: data?.id };
  }
}
