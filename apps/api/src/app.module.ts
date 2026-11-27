import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

import { environmentSchema } from '@config/environment.schema.js';
import { AuditLogModule } from '@infrastructure/audit/audit-log.module.js';
import { LoggerModule } from '@infrastructure/logger/logger.module.js';
import { MailModule } from '@infrastructure/mail/mail.module.js';
import { PrismaSessionVerifierModule } from '@infrastructure/prisma/prisma-session-verifier.module.js';
import { PrismaModule } from '@infrastructure/prisma/prisma.module.js';
import { AccountTokensModule } from '@modules/account-tokens/index.js';
import { AuthModule } from '@modules/auth/index.js';
import { BusinessesModule } from '@modules/businesses/index.js';
import { HealthModule } from '@modules/health/index.js';
import { PortalModule } from '@modules/portal/index.js';
import { ProfileModule } from '@modules/profile/index.js';
import { ReportPeriodsModule } from '@modules/report-periods/index.js';
import { ReportsModule } from '@modules/reports/index.js';
import { UsersModule } from '@modules/users/index.js';
import { SharedModule } from '@shared/shared.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: environmentSchema,
    }),
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 100 }]),
    LoggerModule.forRoot(),
    SharedModule,
    AuditLogModule,
    PrismaSessionVerifierModule,
    PrismaModule,
    AuthModule,
    AccountTokensModule,
    BusinessesModule,
    MailModule,
    HealthModule,
    PortalModule,
    ProfileModule,
    ReportPeriodsModule,
    ReportsModule,
    UsersModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
