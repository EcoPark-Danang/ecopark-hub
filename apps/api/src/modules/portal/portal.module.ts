import { Module } from '@nestjs/common';

import { AuthModule } from '@modules/auth/index.js';
import { JwtAuthGuard } from '@shared/auth/jwt-auth.guard.js';
import { RolesGuard } from '@shared/auth/roles.guard.js';

import { PortalController } from './portal.controller.js';
import { PortalService } from './portal.service.js';

@Module({
  imports: [AuthModule],
  controllers: [PortalController],
  providers: [PortalService, JwtAuthGuard, RolesGuard],
  exports: [PortalService],
})
export class PortalModule {}
