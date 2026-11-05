import { describe, expect, it, vi } from 'vitest';

import { ApplicationLogger } from './application.logger.js';

describe('ApplicationLogger', () => {
  it('forwards structured fields to the Pino logger', () => {
    const pino = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
    const logger = new ApplicationLogger(pino as never);

    logger.info({ event: 'dependency.database.failed' }, 'dependency failed');

    expect(pino.info).toHaveBeenCalledWith(
      { event: 'dependency.database.failed' },
      'dependency failed',
    );
  });

  it('redacts sensitive application fields before forwarding them', () => {
    const pino = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
    const logger = new ApplicationLogger(pino as never);

    logger.warn({ idempotencyKey: 'activation:secret', safe: 'value' });

    expect(pino.warn).toHaveBeenCalledWith(
      { idempotencyKey: '[REDACTED]', safe: 'value' },
      undefined,
    );
  });
});
