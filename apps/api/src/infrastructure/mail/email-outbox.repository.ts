import { Inject, Injectable } from '@nestjs/common';

import type { Prisma } from '@generated/prisma/client.js';
import { PrismaService } from '@infrastructure/prisma/prisma.service.js';

@Injectable()
export class EmailOutboxRepository {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  enqueue(data: Prisma.EmailOutboxUncheckedCreateInput) {
    return this.prisma.emailOutbox.upsert({
      where: { idempotencyKey: data.idempotencyKey },
      create: data,
      update: {},
    });
  }

  findById(id: number) {
    return this.prisma.emailOutbox.findUnique({ where: { id } });
  }

  findDue(limit: number) {
    return this.prisma.emailOutbox.findMany({
      where: {
        status: { in: ['pending', 'failed'] },
        availableAt: { lte: new Date() },
      },
      orderBy: { availableAt: 'asc' },
      take: limit,
    });
  }

  claim(id: number) {
    return this.prisma.emailOutbox.updateMany({
      where: { id, status: { in: ['pending', 'failed'] } },
      data: { status: 'processing', attempts: { increment: 1 } },
    });
  }

  markSent(id: number, providerMessageId: string | undefined) {
    return this.prisma.emailOutbox.update({
      where: { id },
      data: {
        status: 'sent',
        sentAt: new Date(),
        ...(providerMessageId ? { providerMessageId } : {}),
        lastError: null,
      },
    });
  }

  markFailed(id: number, error: string, availableAt: Date, terminal: boolean) {
    return this.prisma.emailOutbox.update({
      where: { id },
      data: {
        status: terminal ? 'failed' : 'pending',
        lastError: error.slice(0, 1000),
        availableAt,
      },
    });
  }
}
