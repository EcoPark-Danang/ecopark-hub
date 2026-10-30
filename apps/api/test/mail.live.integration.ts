import 'dotenv/config';
import { describe, expect, it } from 'vitest';

import {
  Mailer,
  mailIdempotencyKey,
} from '../src/infrastructure/mail/mailer.js';

const recipient = process.env.RESEND_LIVE_TEST_TO;

describe.skipIf(!recipient)('Resend live adapter', () => {
  it('sends one opt-in smoke-test email through the configured sender', async () => {
    const mailer = new Mailer({
      get: (key: string) => process.env[key],
    } as never);

    expect(mailer.usesInMemoryTransport).toBe(false);
    const result = await mailer.send({
      to: recipient as string,
      subject: 'Ecopark Hub Resend smoke test',
      text: 'This is an opt-in Resend adapter smoke test.',
      html: '<p>This is an opt-in Resend adapter smoke test.</p>',
      idempotencyKey: mailIdempotencyKey(
        'live-smoke-test',
        new Date().toISOString(),
      ),
    });

    expect(result.providerMessageId).toEqual(expect.any(String));
  });
});
