import { Inject, Injectable } from '@nestjs/common';

import type { Prisma } from '@generated/prisma/client.js';
import { PrismaService } from '@infrastructure/prisma/prisma.service.js';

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
      orderBy: { monthCount: 'asc' },
      select: { id: true, name: true },
    });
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
      return { ...business, onboardedAt };
    });
  }
}
