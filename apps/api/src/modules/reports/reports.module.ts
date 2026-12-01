import { Module } from '@nestjs/common';

import { AuditLogModule } from '@infrastructure/audit/audit-log.module.js';
import { AuthModule } from '@modules/auth/index.js';
import { JwtAuthGuard } from '@shared/auth/jwt-auth.guard.js';
import { RolesGuard } from '@shared/auth/roles.guard.js';

import { BusinessReportHistoryController } from './business-report-history.controller.js';
import { ReportsController } from './reports.controller.js';
import { ReportsMapper } from './reports.mapper.js';
import { ReportsRepository } from './reports.repository.js';
import { ReportsService, ReportsStepsService } from './reports.service.js';

@Module({
  imports: [AuthModule, AuditLogModule],
  controllers: [ReportsController, BusinessReportHistoryController],
  providers: [
    ReportsService,
    ReportsRepository,
    ReportsMapper,
    JwtAuthGuard,
    RolesGuard,
    {
      provide: ReportsStepsService,
      inject: [ReportsRepository, ReportsService],
      useFactory: (
        repository: ReportsRepository,
        detailReader: ReportsService,
      ) => new ReportsStepsService(repository, detailReader),
    },
  ],
  exports: [ReportsService],
})
export class ReportsModule {}
