import { Inject, Injectable } from '@nestjs/common';

import type { Prisma } from '@generated/prisma/client.js';
import { PrismaService } from '@infrastructure/prisma/prisma.service.js';

export type AuditEvent = {
  actorId: number | null;
  action: string;
  entityType: string;
  entityId: number;
  metadata?: Record<string, unknown>;
};
export type AuditEventInput = Omit<AuditEvent, 'entityId'>;

@Injectable()
export class AuditLogService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async record(event: AuditEvent): Promise<void> {
    await this.prisma.auditLog.create({
      data: this.toData(event),
    });
  }

  recordInTransaction(
    transaction: Prisma.TransactionClient,
    event: AuditEvent,
  ): Promise<unknown> {
    return transaction.auditLog.create({ data: this.toData(event) });
  }

  /** Writes every event with one `createMany` in the caller's transaction. */
  async recordManyInTransaction(
    transaction: Prisma.TransactionClient,
    events: AuditEvent[],
  ): Promise<void> {
    if (events.length === 0) return;
    await transaction.auditLog.createMany({
      data: events.map((event) => this.toData(event)),
    });
  }

  private toData(event: AuditEvent): Prisma.AuditLogUncheckedCreateInput {
    return {
      actorId: event.actorId,
      action: event.action,
      entityType: event.entityType,
      entityId: event.entityId,
      ...(event.metadata
        ? { metadata: event.metadata as Prisma.InputJsonValue }
        : {}),
    };
  }
}
