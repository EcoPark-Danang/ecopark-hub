import { Module } from '@nestjs/common';

import { AuditLogModule } from '@infrastructure/audit/audit-log.module.js';
import { AuthModule } from '@modules/auth/index.js';
import { JwtAuthGuard } from '@shared/auth/jwt-auth.guard.js';
import { RolesGuard } from '@shared/auth/roles.guard.js';

import { ReportsController } from './reports.controller.js';
import { ReportsMapper } from './reports.mapper.js';
import { ReportsRepository } from './reports.repository.js';
import { ReportsService } from './reports.service.js';

@Module({
  imports: [AuthModule, AuditLogModule],
  controllers: [ReportsController],
  providers: [
    ReportsService,
    ReportsRepository,
    ReportsMapper,
    JwtAuthGuard,
    RolesGuard,
  ],
  exports: [ReportsService],
})
export class ReportsModule {}
