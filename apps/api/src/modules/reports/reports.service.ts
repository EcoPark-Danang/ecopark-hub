import { Inject, Injectable } from '@nestjs/common';

import { ERROR_CATALOG } from '@ecopark-hub/api-contract';

import { AppError } from '@shared/errors/app-error.js';
import { ErrorCode } from '@shared/errors/error-code.js';

import type { CreateReportDraftDto } from './dto/create-report-draft.dto.js';
import type { ReportsSetupQueryDto } from './dto/reports-setup-query.dto.js';
import {
  REPORT_AUDIT_ACTIONS,
  REPORT_READER_ROLES,
} from './reports.constants.js';
import { ReportsMapper } from './reports.mapper.js';
import { REPORT_MESSAGES } from './reports.messages.js';
import { ReportsRepository, reportCalendarDate } from './reports.repository.js';

type ReportActor = { id: number; role: string };

function isBusinessActor({ role }: ReportActor): boolean {
  if (role === 'business') return true;
  if (role === 'data_entry' || role === 'officer') return false;
  throw new AppError({
    code: ErrorCode.FORBIDDEN,
    message: ERROR_CATALOG.FORBIDDEN.message,
    status: ERROR_CATALOG.FORBIDDEN.status,
  });
}

// Reading is wider than isBusinessActor, which guards setup and draft creation.
function assertCanRead({ role }: ReportActor): void {
  if (REPORT_READER_ROLES.some((reader) => reader === role)) return;
  throw new AppError({
    code: ErrorCode.FORBIDDEN,
    message: ERROR_CATALOG.FORBIDDEN.message,
    status: ERROR_CATALOG.FORBIDDEN.status,
  });
}

function reportNotFound(): AppError {
  return new AppError({
    code: ErrorCode.NOT_FOUND,
    message: REPORT_MESSAGES.notFound,
    status: 404,
  });
}

@Injectable()
export class ReportsService {
  constructor(
    @Inject(ReportsRepository) private readonly repository: ReportsRepository,
    @Inject(ReportsMapper) private readonly mapper: ReportsMapper,
  ) {}

  async getSetup({ businessId }: ReportsSetupQueryDto, actor: ReportActor) {
    const ownBusinessOnly = isBusinessActor(actor);

    if (!ownBusinessOnly && businessId === undefined) {
      const businesses = await this.repository.listSetupBusinesses();
      return {
        businesses: businesses.map(this.mapper.toSetupBusiness),
        periods: [],
      };
    }

    const business =
      businessId !== undefined && !ownBusinessOnly
        ? await this.repository.findSetupBusiness(businessId)
        : await this.repository.findOwnSetupBusiness(actor.id);

    if (!business) {
      throw new AppError({
        code: ErrorCode.NOT_FOUND,
        message: REPORT_MESSAGES.businessNotFound,
        status: 404,
      });
    }

    const now = new Date(Date.now());
    const calendarDate = reportCalendarDate(now);
    const periods =
      business.reportCycleTypeId === null
        ? []
        : await this.repository.listSetupPeriods({
            businessId: business.id,
            cycleTypeId: business.reportCycleTypeId,
            includeClosed: !ownBusinessOnly,
            now,
            calendarDate,
          });

    return {
      businesses: [this.mapper.toSetupBusiness(business)],
      periods: periods.map((period) =>
        this.mapper.toSetupPeriod(period, now, calendarDate),
      ),
    };
  }

  async getDetail(reportId: number, actor: ReportActor) {
    assertCanRead(actor);

    let businessId: number | undefined;
    if (actor.role === 'business') {
      const business = await this.repository.findOwnSetupBusiness(actor.id);
      if (!business) throw reportNotFound();
      businessId = business.id;
    }

    // Foreign reports get the same 404 as missing ones to avoid disclosing IDs.
    const report = await this.repository.findReportDetail(reportId, businessId);
    if (!report) throw reportNotFound();

    return this.mapper.toDetail(report);
  }

  async createOrResumeDraft(input: CreateReportDraftDto, actor: ReportActor) {
    const ownBusinessOnly = isBusinessActor(actor);
    const business = ownBusinessOnly
      ? await this.repository.findOwnSetupBusiness(actor.id)
      : await this.repository.findSetupBusiness(input.businessId);

    if (!business) {
      throw new AppError({
        code: ErrorCode.NOT_FOUND,
        message: REPORT_MESSAGES.businessNotFound,
        status: 404,
      });
    }
    if (business.id !== input.businessId) {
      throw new AppError({
        code: ErrorCode.FORBIDDEN,
        message: ERROR_CATALOG.FORBIDDEN.message,
        status: ERROR_CATALOG.FORBIDDEN.status,
      });
    }

    const now = new Date(Date.now());
    const period =
      business.reportCycleTypeId === null
        ? null
        : await this.repository.findEligiblePeriod(input.periodId, {
            cycleTypeId: business.reportCycleTypeId,
            includeClosed: !ownBusinessOnly,
            now,
            calendarDate: reportCalendarDate(now),
          });
    if (!period) {
      const code = ErrorCode.PERIOD_NOT_ELIGIBLE;
      throw new AppError({ code, ...ERROR_CATALOG[code] });
    }

    const { created, report } =
      await this.repository.createOrFindDraftWithAudit(input, {
        actorId: actor.id,
        action: REPORT_AUDIT_ACTIONS.created,
        entityType: 'report',
        metadata: { businessId: input.businessId, periodId: input.periodId },
      });
    if (report.status !== 'draft' && report.status !== 'rejected') {
      const code = ErrorCode.REPORT_IMMUTABLE;
      throw new AppError({ code, ...ERROR_CATALOG[code] });
    }

    return { created, summary: this.mapper.toSummary(report) };
  }
}
