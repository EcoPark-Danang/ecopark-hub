import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { SESSION_VERIFIER, type SessionVerifier } from './session-verifier.js';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    @Inject(JwtService) private readonly jwt: JwtService,
    @Inject(SESSION_VERIFIER) private readonly sessions: SessionVerifier,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<{ headers: { authorization?: string }; user?: unknown }>();
    const token = request.headers.authorization?.replace(/^Bearer\s+/i, '');

    if (!token) {
      throw new UnauthorizedException();
    }

    try {
      const payload = await this.jwt.verifyAsync<{
        sub?: unknown;
        sid?: unknown;
      }>(token);
      const sessionId = typeof payload.sid === 'number' ? payload.sid : null;
      const userId = typeof payload.sub === 'number' ? payload.sub : null;
      if (!sessionId || !userId) {
        throw new UnauthorizedException();
      }

      const session = await this.sessions.verify(sessionId, userId);
      if (!session) {
        throw new UnauthorizedException();
      }

      request.user = { ...session, sub: session.id };
      return true;
    } catch {
      throw new UnauthorizedException();
    }
  }
}
