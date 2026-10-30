import { Global, Module } from '@nestjs/common';

import { SESSION_VERIFIER } from '@shared/auth/session-verifier.js';

import { PrismaSessionVerifier } from './prisma-session-verifier.js';

@Global()
@Module({
  providers: [
    PrismaSessionVerifier,
    { provide: SESSION_VERIFIER, useExisting: PrismaSessionVerifier },
  ],
  exports: [SESSION_VERIFIER],
})
export class PrismaSessionVerifierModule {}
