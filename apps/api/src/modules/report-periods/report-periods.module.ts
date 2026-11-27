import { Module } from '@nestjs/common';

import { AuthModule } from '@modules/auth/index.js';
import { JwtAuthGuard } from '@shared/auth/jwt-auth.guard.js';
import { RolesGuard } from '@shared/auth/roles.guard.js';

import { ReportPeriodsController } from './report-periods.controller.js';
import { ReportPeriodsMapper } from './report-periods.mapper.js';
import { ReportPeriodsRepository } from './report-periods.repository.js';
import { ReportPeriodsService } from './report-periods.service.js';

@Module({
  imports: [AuthModule],
  controllers: [ReportPeriodsController],
  providers: [
    ReportPeriodsService,
    ReportPeriodsRepository,
    ReportPeriodsMapper,
    JwtAuthGuard,
    RolesGuard,
  ],
  exports: [ReportPeriodsService],
})
export class ReportPeriodsModule {}
