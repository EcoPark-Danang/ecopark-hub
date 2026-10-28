import { Module } from '@nestjs/common';

import { AuthModule } from '@modules/auth/index.js';
import { JwtAuthGuard } from '@shared/auth/jwt-auth.guard.js';
import { RolesGuard } from '@shared/auth/roles.guard.js';

import { ProfileController } from './profile.controller.js';
import { ProfileService } from './profile.service.js';

@Module({
  imports: [AuthModule],
  controllers: [ProfileController],
  providers: [ProfileService, JwtAuthGuard, RolesGuard],
})
export class ProfileModule {}
