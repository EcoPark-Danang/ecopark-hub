import { Inject, Injectable } from '@nestjs/common';

import type { Prisma } from '@generated/prisma/client.js';
import { PrismaService } from '@infrastructure/prisma/prisma.service.js';
import {
  BUSINESS_CYCLE_CHANGED_ACTION,
  findCycleLockedYear,
  lockBusinessRow,
  resolveCycleChange,
} from '@shared/report-periods/cycle-change.js';

@Injectable()
export class PortalRepository {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  findBusinessPortal(userId: number) {
    return Promise.all([
      this.prisma.user.findFirst({
        where: {
          id: userId,
          role: 'business',
          status: 'active',
          deletedAt: null,
          business: { is: { deletedAt: null } },
        },
        select: {
          onboardedAt: true,
          business: {
            include: {
              zone: { select: { id: true, name: true } },
              reportCycleType: { select: { id: true, name: true } },
            },
          },
        },
      }),
      this.listReportCycleTypes(),
    ]);
  }

  listReportCycleTypes() {
    return this.prisma.reportCycleType.findMany({
      where: { code: { not: 'supplementary' } },
      orderBy: { monthCount: 'asc' },
      select: { id: true, name: true },
    });
  }

  findCycleLockedYear(businessId: number, now: Date) {
    return findCycleLockedYear(this.prisma, businessId, now);
  }

  findBusinessAccount(userId: number) {
    return this.prisma.user.findFirst({
      where: {
        id: userId,
        role: 'business',
        status: 'active',
        deletedAt: null,
        business: { is: { deletedAt: null } },
      },
      select: { businessId: true, business: { select: { id: true } } },
    });
  }

  confirmOnboarding(
    userId: number,
    businessId: number,
    input: {
      name: string;
      email: string;
      phone: string;
      address: string;
      operatingStatus: 'active' | 'temporarily_closed' | 'closed';
      isFdi: boolean;
      reportCycleTypeId: number | null;
    },
    onboardedAt: Date,
  ) {
    return this.prisma.$transaction(async (transaction) => {
      await lockBusinessRow(transaction, businessId);
      const existing = await transaction.business.findUniqueOrThrow({
        where: { id: businessId },
        select: { reportCycleTypeId: true },
      });
      const cycleChange = await resolveCycleChange(transaction, {
        businessId,
        current: existing.reportCycleTypeId,
        next: input.reportCycleTypeId,
        now: onboardedAt,
      });
      const business = await transaction.business.update({
        where: { id: businessId },
        data: {
          name: input.name,
          email: input.email.toLowerCase(),
          phone: input.phone,
          address: input.address,
          operatingStatus: input.operatingStatus,
          isFdi: input.isFdi,
          reportCycleType:
            input.reportCycleTypeId === null
              ? { disconnect: true }
              : { connect: { id: input.reportCycleTypeId } },
          updatedBy: { connect: { id: userId } },
        },
        include: {
          zone: { select: { id: true, name: true } },
          reportCycleType: { select: { id: true, name: true } },
        },
      });
      await transaction.user.update({
        where: { id: userId },
        data: {
          email: input.email.toLowerCase(),
          fullName: input.name,
          onboardedAt,
        },
      });
      await transaction.auditLog.create({
        data: {
          actorId: userId,
          action: 'business.onboarding_confirmed',
          entityType: 'business',
          entityId: businessId,
          metadata: {
            changedFields: Object.keys(input),
          } as Prisma.InputJsonValue,
        },
      });
      if (cycleChange) {
        await transaction.auditLog.create({
          data: {
            actorId: userId,
            action: BUSINESS_CYCLE_CHANGED_ACTION,
            entityType: 'business',
            entityId: businessId,
            metadata: cycleChange as Prisma.InputJsonValue,
          },
        });
      }
      const reportCycleLockedYear = await findCycleLockedYear(
        transaction,
        businessId,
        onboardedAt,
      );
      return { ...business, onboardedAt, reportCycleLockedYear };
    });
  }
}
