import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { MailModule } from '@infrastructure/mail/mail.module.js';
import { AccountTokensModule } from '@modules/account-tokens/index.js';
import { AuthModule } from '@modules/auth/index.js';
import { JwtAuthGuard } from '@shared/auth/jwt-auth.guard.js';
import { RolesGuard } from '@shared/auth/roles.guard.js';

import { BusinessesController } from './businesses.controller.js';
import { BusinessesMapper } from './businesses.mapper.js';
import { BusinessesRepository } from './businesses.repository.js';
import { BusinessesService } from './businesses.service.js';

@Module({
  imports: [AccountTokensModule, MailModule, AuthModule, ConfigModule],
  controllers: [BusinessesController],
  providers: [
    BusinessesService,
    BusinessesRepository,
    BusinessesMapper,
    JwtAuthGuard,
    RolesGuard,
  ],
  exports: [BusinessesService],
})
export class BusinessesModule {}
