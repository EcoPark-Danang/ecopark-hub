import { describe, expect, it, vi } from 'vitest';

import { AuditLogService } from './audit-log.service.js';

describe('AuditLogService', () => {
  it('records a structured mutation event', async () => {
    const create = vi.fn().mockResolvedValue({ id: 1 });
    const service = new AuditLogService({ auditLog: { create } } as never);

    await service.record({
      actorId: 7,
      action: 'business.created',
      entityType: 'business',
      entityId: 11,
      metadata: { source: 'admin' },
    });

    expect(create).toHaveBeenCalledWith({
      data: {
        actorId: 7,
        action: 'business.created',
        entityType: 'business',
        entityId: 11,
        metadata: { source: 'admin' },
      },
    });
  });

  it('records through the caller transaction', async () => {
    const create = vi.fn().mockResolvedValue({ id: 2 });
    const service = new AuditLogService({
      auditLog: { create: vi.fn() },
    } as never);

    await service.recordInTransaction({ auditLog: { create } } as never, {
      actorId: 7,
      action: 'business.created',
      entityType: 'business',
      entityId: 11,
    });

    expect(create).toHaveBeenCalledWith({
      data: {
        actorId: 7,
        action: 'business.created',
        entityType: 'business',
        entityId: 11,
      },
    });
  });
});
