import { Inject, Injectable } from '@nestjs/common';

import { PrismaService } from '@infrastructure/prisma/prisma.service.js';
import { AppError } from '@shared/errors/app-error.js';
import { ErrorCode } from '@shared/errors/error-code.js';

export type ConfirmBusinessOnboardingInput = {
  name: string;
  email: string;
  phone: string;
  address: string;
  operatingStatus: 'active' | 'temporarily_closed' | 'closed';
  isFdi: boolean;
  reportCycleTypeId: number | null;
};

@Injectable()
export class PortalService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async getBusiness(userId: number) {
    const [account, reportCycleTypes] = await Promise.all([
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
      this.prisma.reportCycleType.findMany({
        orderBy: { monthCount: 'asc' },
        select: { id: true, name: true },
      }),
    ]);

    if (!account?.business) {
      throw new AppError({
        code: ErrorCode.NOT_FOUND,
        message: 'Không tìm thấy thông tin doanh nghiệp.',
        status: 404,
      });
    }

    return {
      ...account.business,
      onboardedAt: account.onboardedAt,
      reportCycleTypes,
    };
  }

  async confirmOnboarding(
    userId: number,
    input: ConfirmBusinessOnboardingInput,
  ) {
    const account = await this.prisma.user.findFirst({
      where: {
        id: userId,
        role: 'business',
        status: 'active',
        deletedAt: null,
        business: { is: { deletedAt: null } },
      },
      select: { businessId: true, business: { select: { id: true } } },
    });

    if (!account?.businessId || !account.business) {
      throw new AppError({
        code: ErrorCode.NOT_FOUND,
        message: 'Không tìm thấy thông tin doanh nghiệp.',
        status: 404,
      });
    }

    const businessId = account.businessId;
    const onboardedAt = new Date();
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
          metadata: { changedFields: Object.keys(input) },
        },
      });

      return { ...business, onboardedAt };
    });
  }
}
