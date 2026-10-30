import { ServiceUnavailableException } from '@nestjs/common';

import { describe, expect, it, vi } from 'vitest';

import type { PrismaService } from '@infrastructure/prisma/prisma.service.js';

import { ReadinessController } from './readiness.controller.js';

describe('ReadinessController', () => {
  it('returns ok when the database query succeeds', async () => {
    const prisma = { $queryRaw: vi.fn().mockResolvedValue([{ value: 1 }]) };
    await expect(
      new ReadinessController(
        prisma as unknown as PrismaService,
      ).getReadiness(),
    ).resolves.toEqual({ status: 'ok', database: 'up' });
  });

  it('throws 503 when the database query fails', async () => {
    const prisma = { $queryRaw: vi.fn().mockRejectedValue(new Error('down')) };
    await expect(
      new ReadinessController(
        prisma as unknown as PrismaService,
      ).getReadiness(),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
