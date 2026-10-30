import { Inject, Injectable } from '@nestjs/common';

import type {
  AuthenticatedPrincipal,
  SessionVerifier,
} from '@shared/auth/session-verifier.js';

import { PrismaService } from './prisma.service.js';

@Injectable()
export class PrismaSessionVerifier implements SessionVerifier {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async verify(
    sessionId: number,
    userId: number,
  ): Promise<AuthenticatedPrincipal | null> {
    const session = await this.prisma.authSession.findFirst({
      where: {
        id: sessionId,
        userId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
        user: { status: 'active', deletedAt: null },
      },
      select: {
        user: {
          select: { id: true, role: true, status: true, businessId: true },
        },
      },
    });
    return session?.user ?? null;
  }
}
