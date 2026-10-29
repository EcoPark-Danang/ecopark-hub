import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { environmentSchema } from '@config/environment.schema.js';
import { MailModule } from '@infrastructure/mail/mail.module.js';
import { PrismaModule } from '@infrastructure/prisma/prisma.module.js';
import { AccountTokensModule } from '@modules/account-tokens/index.js';
import { AuthModule } from '@modules/auth/index.js';
import { BusinessesModule } from '@modules/businesses/index.js';
import { HealthModule } from '@modules/health/index.js';
import { PortalModule } from '@modules/portal/index.js';
import { ProfileModule } from '@modules/profile/index.js';
import { UsersModule } from '@modules/users/index.js';
import { SharedModule } from '@shared/shared.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: environmentSchema,
    }),
    SharedModule,
    PrismaModule,
    AuthModule,
    AccountTokensModule,
    BusinessesModule,
    MailModule,
    HealthModule,
    PortalModule,
    ProfileModule,
    UsersModule,
  ],
})
export class AppModule {}
