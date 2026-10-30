import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';

import { AccountTokensModule } from '@modules/account-tokens/index.js';
import { JwtAuthGuard } from '@shared/auth/jwt-auth.guard.js';

import { AuthController } from './auth.controller.js';
import { AuthMapper } from './auth.mapper.js';
import { AuthRepository } from './auth.repository.js';
import { AuthService } from './auth.service.js';
import { PasswordService } from './password.service.js';

@Module({
  imports: [
    AccountTokensModule,
    ConfigModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('AUTH_ACCESS_SECRET'),
        signOptions: {
          expiresIn: config.getOrThrow<number>('AUTH_ACCESS_TTL_SECONDS'),
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    PasswordService,
    AuthRepository,
    AuthMapper,
    JwtAuthGuard,
  ],
  exports: [AuthService, PasswordService, JwtModule, JwtAuthGuard],
})
export class AuthModule {}
