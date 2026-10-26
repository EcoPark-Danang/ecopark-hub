import { ServiceUnavailableException } from '@nestjs/common';

import { describe, expect, it, vi } from 'vitest';

import type { PrismaService } from '@infrastructure/prisma/prisma.service.js';

import { HealthController } from './health.controller.js';

describe('HealthController readiness', () => {
  it('returns ok when the database query succeeds', async () => {
    const prisma = {
      $queryRaw: vi.fn().mockResolvedValue([{ '?column?': 1 }]),
    };
    const controller = new HealthController(prisma as unknown as PrismaService);

    await expect(controller.getReadiness()).resolves.toEqual({
      status: 'ok',
      database: 'up',
    });
  });

  it('throws 503 when the database query fails', async () => {
    const prisma = {
      $queryRaw: vi.fn().mockRejectedValue(new Error('database is down')),
    };
    const controller = new HealthController(prisma as unknown as PrismaService);

    await expect(controller.getReadiness()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
