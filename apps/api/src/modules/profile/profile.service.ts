import { Inject, Injectable } from '@nestjs/common';

import { PrismaService } from '@infrastructure/prisma/prisma.service.js';
import { PasswordService } from '@modules/auth/index.js';
import { AppError } from '@shared/errors/app-error.js';
import { ErrorCode } from '@shared/errors/error-code.js';

@Injectable()
export class ProfileService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(PasswordService) private readonly passwords: PasswordService,
  ) {}

  async getProfile(userId: number) {
    const user = await this.findUser(userId);
    return { user: this.toProfile(user) };
  }

  async updateProfile(
    userId: number,
    input: { fullName: string; phone: string | null },
  ) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { fullName: input.fullName, phone: input.phone },
    });
    return this.getProfile(userId);
  }

  async changePassword(
    userId: number,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = await this.findUser(userId);
    if (
      !user.passwordHash ||
      !(await this.passwords.verify(user.passwordHash, currentPassword))
    ) {
      throw new AppError({
        code: ErrorCode.INVALID_CREDENTIALS,
        message: 'Mật khẩu hiện tại không đúng.',
        status: 400,
      });
    }
    const passwordHash = await this.passwords.hash(newPassword);
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });
    await this.prisma.authSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private async findUser(userId: number) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, status: 'active', deletedAt: null },
      include: {
        business: {
          select: {
            name: true,
            zoneId: true,
            zone: { select: { name: true } },
          },
        },
        officerAssignments: {
          select: { zoneId: true, zone: { select: { name: true } } },
        },
      },
    });
    if (!user) {
      throw new AppError({
        code: ErrorCode.NOT_FOUND,
        message: 'Không tìm thấy hồ sơ.',
        status: 404,
      });
    }
    return user;
  }

  private toProfile(user: Awaited<ReturnType<ProfileService['findUser']>>) {
    const zoneIds =
      user.role === 'business' && user.business
        ? [user.business.zoneId]
        : user.officerAssignments.map(({ zoneId }) => zoneId);
    const zoneName =
      user.role === 'business'
        ? (user.business?.zone.name ?? null)
        : user.officerAssignments.length === 1
          ? (user.officerAssignments[0]?.zone.name ?? null)
          : null;

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      status: user.status,
      businessId: user.businessId,
      zoneIds,
      onboardingRequired: user.role === 'business' && !user.onboardedAt,
      phone: user.phone,
      businessName: user.business?.name ?? null,
      zoneName,
    };
  }
}
