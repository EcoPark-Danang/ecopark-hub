import { Inject, Injectable } from '@nestjs/common';

import { PrismaService } from '@infrastructure/prisma/prisma.service.js';

@Injectable()
export class ProfileRepository {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  findActiveUser(userId: number) {
    return this.prisma.user.findFirst({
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
  }

  updateProfile(
    userId: number,
    data: { fullName: string; phone: string | null },
  ) {
    return this.prisma.user.update({ where: { id: userId }, data });
  }

  updatePassword(userId: number, passwordHash: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });
  }

  revokeSessions(userId: number) {
    return this.prisma.authSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
