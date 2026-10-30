import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { MailModule } from '@infrastructure/mail/mail.module.js';
import { AccountTokensModule } from '@modules/account-tokens/index.js';
import { AuthModule } from '@modules/auth/index.js';
import { JwtAuthGuard } from '@shared/auth/jwt-auth.guard.js';
import { RolesGuard } from '@shared/auth/roles.guard.js';

import { UsersController } from './users.controller.js';
import { UsersMapper } from './users.mapper.js';
import { UsersRepository } from './users.repository.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [AccountTokensModule, AuthModule, ConfigModule, MailModule],
  controllers: [UsersController],
  providers: [
    UsersService,
    UsersRepository,
    UsersMapper,
    JwtAuthGuard,
    RolesGuard,
  ],
})
export class UsersModule {}
