import { describe, expect, it, vi } from 'vitest';

import { Prisma } from '@generated/prisma/client.js';
import { AuditLogService } from '@infrastructure/audit/audit-log.service.js';
import type { PrismaService } from '@infrastructure/prisma/prisma.service.js';

import { ReportsRepository } from './reports.repository.js';

describe('ReportsRepository draft identity collision', () => {
  it('fails with the original conflict after a single reread if no winner is found', async () => {
    const conflict = new Prisma.PrismaClientKnownRequestError(
      'Unique constraint failed',
      {
        code: 'P2002',
        clientVersion: 'test',
        meta: { target: 'reports_business_id_period_id_key' },
      },
    );
    const prisma = {
      $transaction: vi.fn().mockRejectedValue(conflict),
      report: { findUnique: vi.fn().mockResolvedValue(null) },
    };
    const client = prisma as unknown as PrismaService;
    const repository = new ReportsRepository(
      client,
      new AuditLogService(client),
    );

    await expect(
      repository.createOrFindDraftWithAudit(
        { businessId: 101, periodId: 202 },
        { actorId: 42, action: 'report.created', entityType: 'report' },
      ),
    ).rejects.toBe(conflict);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(prisma.report.findUnique).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        where: { businessId_periodId: { businessId: 101, periodId: 202 } },
      }),
    );
  });
});
