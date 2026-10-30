import { Inject, Injectable } from '@nestjs/common';

import type { Prisma } from '@generated/prisma/client.js';
import {
  type AuditEventInput,
  AuditLogService,
} from '@infrastructure/audit/audit-log.service.js';
import { PrismaService } from '@infrastructure/prisma/prisma.service.js';

@Injectable()
export class BusinessesRepository {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditLogService) private readonly audit: AuditLogService,
  ) {}

  createWithAudit(
    data: Prisma.BusinessUncheckedCreateInput,
    event: AuditEventInput,
  ) {
    return this.prisma.$transaction(async (transaction) => {
      const business = await transaction.business.create({ data });
      await this.audit.recordInTransaction(transaction, {
        ...event,
        entityId: business.id,
      });
      return business;
    });
  }

  findForInvitation(id: number) {
    return this.prisma.business.findFirstOrThrow({
      where: { id, deletedAt: null },
      include: { user: true },
    });
  }

  createBusinessUser(data: Prisma.UserUncheckedCreateInput) {
    return this.prisma.user.create({ data });
  }

  findPage(where: Prisma.BusinessWhereInput, skip: number, take: number) {
    return this.prisma.business.findMany({
      where,
      skip,
      take,
      include: {
        zone: true,
        user: {
          include: {
            accountTokens: {
              where: {
                purpose: 'activation',
                consumedAt: null,
                revokedAt: null,
              },
              orderBy: { createdAt: 'desc' },
              take: 1,
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  count(where: Prisma.BusinessWhereInput) {
    return this.prisma.business.count({ where });
  }
}
