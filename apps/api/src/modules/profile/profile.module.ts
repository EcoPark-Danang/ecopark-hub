import { Module } from '@nestjs/common';

import { AuthModule } from '@modules/auth/index.js';
import { JwtAuthGuard } from '@shared/auth/jwt-auth.guard.js';
import { RolesGuard } from '@shared/auth/roles.guard.js';

import { ProfileController } from './profile.controller.js';
import { ProfileMapper } from './profile.mapper.js';
import { ProfileRepository } from './profile.repository.js';
import { ProfileService } from './profile.service.js';

@Module({
  imports: [AuthModule],
  controllers: [ProfileController],
  providers: [
    ProfileService,
    ProfileRepository,
    ProfileMapper,
    JwtAuthGuard,
    RolesGuard,
  ],
})
export class ProfileModule {}
