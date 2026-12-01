import { Inject, Injectable, Optional } from '@nestjs/common';

import {
  type BusinessReportHistoryQuery,
  ERROR_CATALOG,
  type ReportDetail,
  type ReportHistoryQuery,
  type ReportReviewQueueQuery,
} from '@ecopark-hub/api-contract';

import { ApplicationLogger } from '@infrastructure/logger/application.logger.js';
import { AppError } from '@shared/errors/app-error.js';
import { ErrorCode } from '@shared/errors/error-code.js';
import { buildOffsetPaginationMeta } from '@shared/pagination/pagination.helpers.js';
import { cycleScopeWhere } from '@shared/report-periods/cycle-lock.js';
import { reportCalendarDate } from '@shared/report-periods/period-rules.js';

import type {
  CreateReportDraftCommand,
  CreateReportDraftDto,
} from './dto/create-report-draft.dto.js';
import type { ReportReopenCommand } from './dto/report-reopen.dto.js';
import type { ReportReviewCommand } from './dto/report-review.dto.js';
import type { ReportStepCommand } from './dto/report-step-command.dto.js';
import type { ReportSubmitCommand } from './dto/report-submit.dto.js';
import type { ReportDetailResult } from './dto/reports-response.dto.js';
import type { ReportsSetupQueryDto } from './dto/reports-setup-query.dto.js';
import {
  validateSubmitProgress,
  validateSubmitSections,
} from './report-submit.validation.js';
import type {
  ReportActor,
  ReportDetailReader,
} from './reports-detail.contract.js';
import {
  EDITABLE_REPORT_STATUSES,
  REPORT_AUDIT_ACTIONS,
  REPORT_READER_ROLES,
  REPORT_STEPS,
} from './reports.constants.js';
import { ReportsMapper } from './reports.mapper.js';
import { REPORT_MESSAGES } from './reports.messages.js';
import { ReportsRepository } from './reports.repository.js';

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

function assertCanReadReviewQueue({ role }: ReportActor): void {
  if (role === 'admin' || role === 'officer' || role === 'data_entry') return;
  throw new AppError({
    code: ErrorCode.FORBIDDEN,
    message: ERROR_CATALOG.FORBIDDEN.message,
    status: ERROR_CATALOG.FORBIDDEN.status,
  });
}

function assertCanReadCreatorHistory({ role }: ReportActor): void {
  if (role === 'business' || role === 'data_entry' || role === 'officer') {
    return;
  }
  throw new AppError({
    code: ErrorCode.FORBIDDEN,
    message: ERROR_CATALOG.FORBIDDEN.message,
    status: ERROR_CATALOG.FORBIDDEN.status,
  });
}

function assertCanReadBusinessHistory({ role }: ReportActor): void {
  if (role === 'admin' || role === 'officer' || role === 'viewer') return;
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
    @Optional()
    @Inject(ApplicationLogger)
    private readonly logger?: Pick<ApplicationLogger, 'warn'>,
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
    const periods = await this.repository.listSetupPeriods({
      businessId: business.id,
      cycleScope: await this.cycleScopeOf(business),
      includeClosed: !ownBusinessOnly,
      now,
      calendarDate: reportCalendarDate(now),
    });

    return {
      businesses: [this.mapper.toSetupBusiness(business)],
      periods: periods.map((period) => this.mapper.toSetupPeriod(period, now)),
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

  async listReviewQueue(query: ReportReviewQueueQuery, actor: ReportActor) {
    assertCanReadReviewQueue(actor);
    const skip = (query.page - 1) * query.limit;
    const [records, total] = await Promise.all([
      this.repository.findReviewQueuePage(query, actor, skip, query.limit),
      this.repository.countReviewQueue(query, actor),
    ]);

    return {
      items: records.map((record) => this.mapper.toReviewQueueItem(record)),
      pagination: buildOffsetPaginationMeta(total, {
        page: query.page,
        limit: query.limit,
      }),
    };
  }

  async listHistory(query: ReportHistoryQuery, actor: ReportActor) {
    assertCanReadCreatorHistory(actor);
    if (actor.role === 'business' && query.businessId !== undefined) {
      throw new AppError({
        code: ErrorCode.FORBIDDEN,
        message: ERROR_CATALOG.FORBIDDEN.message,
        status: ERROR_CATALOG.FORBIDDEN.status,
      });
    }

    const result = await this.repository.findHistoryPage(query, actor);
    return {
      data: { items: result.items, counts: result.counts },
      pagination: buildOffsetPaginationMeta(result.total, query),
    };
  }

  async listBusinessHistory(
    query: BusinessReportHistoryQuery,
    businessId: number,
    actor: ReportActor,
  ) {
    assertCanReadBusinessHistory(actor);

    const result = await this.repository.findBusinessHistoryPage(
      query,
      businessId,
    );
    if (!result) {
      throw new AppError({
        code: ErrorCode.NOT_FOUND,
        message: REPORT_MESSAGES.businessNotFound,
        status: 404,
      });
    }

    return {
      data: { items: result.items, counts: result.counts },
      pagination: buildOffsetPaginationMeta(result.total, query),
    };
  }

  async createOrResumeDraft(input: CreateReportDraftDto, actor: ReportActor) {
    const ownBusinessOnly = isBusinessActor(actor);
    if (!ownBusinessOnly && input.businessId === undefined) {
      throw new AppError({
        code: ErrorCode.VALIDATION_ERROR,
        message: ERROR_CATALOG.VALIDATION_ERROR.message,
        status: ERROR_CATALOG.VALIDATION_ERROR.status,
      });
    }

    const business = ownBusinessOnly
      ? await this.repository.findOwnSetupBusiness(actor.id)
      : await this.repository.findSetupBusiness(input.businessId!);

    if (!business) {
      throw new AppError({
        code: ErrorCode.NOT_FOUND,
        message: REPORT_MESSAGES.businessNotFound,
        status: 404,
      });
    }
    if (
      ownBusinessOnly &&
      input.businessId !== undefined &&
      business.id !== input.businessId
    ) {
      this.logger?.warn(
        {
          event: 'report.business_context_mismatch',
          actorId: actor.id,
          actorBusinessId: business.id,
          inputBusinessId: input.businessId,
          periodId: input.periodId,
        },
        'report.business_context_mismatch',
      );
      throw new AppError({
        code: ErrorCode.REPORT_BUSINESS_CONTEXT_MISMATCH,
        message: ERROR_CATALOG.REPORT_BUSINESS_CONTEXT_MISMATCH.message,
        status: ERROR_CATALOG.REPORT_BUSINESS_CONTEXT_MISMATCH.status,
      });
    }

    const command: CreateReportDraftCommand = {
      businessId: business.id,
      periodId: input.periodId,
    };

    const now = new Date(Date.now());
    // Period eligibility is checked inside the draft transaction, after the
    // business row lock, so a concurrent cycle change cannot slip between.
    const outcome = await this.repository.createOrFindDraftWithAudit(
      command,
      {
        includeClosed: !ownBusinessOnly,
        now,
        calendarDate: reportCalendarDate(now),
      },
      {
        actorId: actor.id,
        action: REPORT_AUDIT_ACTIONS.created,
        entityType: 'report',
        metadata: command,
      },
    );
    if (!outcome) {
      const code = ErrorCode.PERIOD_NOT_ELIGIBLE;
      throw new AppError({ code, ...ERROR_CATALOG[code] });
    }

    const { created, report } = outcome;
    if (report.status !== 'draft' && report.status !== 'rejected') {
      const code = ErrorCode.REPORT_IMMUTABLE;
      throw new AppError({ code, ...ERROR_CATALOG[code] });
    }

    return { created, summary: this.mapper.toSummary(report) };
  }

  async reopenReport(
    command: ReportReopenCommand,
    actor: ReportActor,
  ): Promise<ReportDetail> {
    if (actor.role !== 'admin') {
      throw new AppError({
        code: ErrorCode.FORBIDDEN,
        ...ERROR_CATALOG[ErrorCode.FORBIDDEN],
      });
    }

    const report = await this.repository.findReopenState(
      command.reportId,
      actor,
    );
    if (report === null) throw reportNotFound();
    if (report === 'forbidden') {
      throw new AppError({
        code: ErrorCode.FORBIDDEN,
        ...ERROR_CATALOG[ErrorCode.FORBIDDEN],
      });
    }
    if (report.status !== 'approved') {
      const code = ErrorCode.REPORT_STATUS_INVALID;
      throw new AppError({ code, ...ERROR_CATALOG[code] });
    }
    if (report.version !== command.expectedVersion) {
      throw reportEditConflict(report.version);
    }

    const applied = await this.repository.reopenWithAudit({
      command,
      actor,
      now: new Date(Date.now()),
    });
    if (applied.status !== 'applied') {
      const current = await this.repository.findReopenState(
        command.reportId,
        actor,
      );
      if (current === null) throw reportNotFound();
      if (current === 'forbidden') {
        throw new AppError({
          code: ErrorCode.FORBIDDEN,
          ...ERROR_CATALOG[ErrorCode.FORBIDDEN],
        });
      }
      if (current.version !== command.expectedVersion) {
        throw reportEditConflict(current.version);
      }
      const code = ErrorCode.REPORT_STATUS_INVALID;
      throw new AppError({ code, ...ERROR_CATALOG[code] });
    }

    return detailOnly(await this.getDetail(command.reportId, actor));
  }

  async submitReport(command: ReportSubmitCommand, actor: ReportActor) {
    const ownBusinessOnly = isBusinessActor(actor);
    const report = await this.repository.findSubmitState(
      command.reportId,
      actor,
    );
    if (report === null) throw reportNotFound();
    if (report === 'forbidden') {
      throw new AppError({
        code: ErrorCode.FORBIDDEN,
        ...ERROR_CATALOG[ErrorCode.FORBIDDEN],
      });
    }
    if (report.status === 'approved' || report.status === 'overdue') {
      const code = ErrorCode.REPORT_IMMUTABLE;
      throw new AppError({ code, ...ERROR_CATALOG[code] });
    }
    if (report.status !== 'draft' && report.status !== 'rejected') {
      const code = ErrorCode.REPORT_STATUS_INVALID;
      throw new AppError({ code, ...ERROR_CATALOG[code] });
    }

    const now = new Date(Date.now());
    if (
      report.period.archivedAt ||
      !report.period.submissionDeadline ||
      report.period.startDate > reportCalendarDate(now) ||
      (ownBusinessOnly && report.period.submissionDeadline < now)
    ) {
      const code = ErrorCode.PERIOD_NOT_ELIGIBLE;
      throw new AppError({ code, ...ERROR_CATALOG[code] });
    }
    if (report.version !== command.expectedVersion) {
      throw reportEditConflict(report.version);
    }

    const issues = validateSubmitProgress(report.stepProgress);
    if (issues.length > 0) {
      const code = ErrorCode.REPORT_NOT_READY;
      throw new AppError({ code, ...ERROR_CATALOG[code], details: { issues } });
    }

    const { detail } = this.mapper.toDetail(report);
    const sectionIssues = validateSubmitSections(detail.sections);
    if (sectionIssues.length > 0) {
      const code = ErrorCode.VALIDATION_ERROR;
      throw new AppError({
        code,
        ...ERROR_CATALOG[code],
        details: { issues: sectionIssues },
      });
    }

    const applied = await this.repository.submitWithAudit({
      command,
      actor,
      now,
    });
    if (applied.status !== 'applied') {
      const current = await this.repository.findSubmitState(
        command.reportId,
        actor,
      );
      if (
        current &&
        current !== 'forbidden' &&
        current.version !== command.expectedVersion
      ) {
        throw reportEditConflict(current.version);
      }
      const code = ErrorCode.REPORT_STATUS_INVALID;
      throw new AppError({ code, ...ERROR_CATALOG[code] });
    }

    return detailOnly(await this.getDetail(command.reportId, actor));
  }

  async reviewReport(
    command: ReportReviewCommand,
    actor: ReportActor,
  ): Promise<ReportDetail> {
    if (
      actor.role !== 'admin' &&
      actor.role !== 'officer' &&
      actor.role !== 'data_entry'
    ) {
      throw new AppError({
        code: ErrorCode.FORBIDDEN,
        ...ERROR_CATALOG[ErrorCode.FORBIDDEN],
      });
    }

    const report = await this.repository.findReviewState(
      command.reportId,
      actor,
    );
    if (report === null) throw reportNotFound();
    if (report === 'forbidden') {
      throw new AppError({
        code: ErrorCode.FORBIDDEN,
        ...ERROR_CATALOG[ErrorCode.FORBIDDEN],
      });
    }
    if (report.status !== 'under_review') {
      const code = ErrorCode.REPORT_STATUS_INVALID;
      throw new AppError({ code, ...ERROR_CATALOG[code] });
    }
    if (report.version !== command.expectedVersion) {
      throw reportEditConflict(report.version);
    }

    const applied = await this.repository.reviewWithAudit({
      command,
      actor,
      now: new Date(Date.now()),
    });
    if (applied.status !== 'applied') {
      const current = await this.repository.findReviewState(
        command.reportId,
        actor,
      );
      if (current === null) throw reportNotFound();
      if (current === 'forbidden') {
        throw new AppError({
          code: ErrorCode.FORBIDDEN,
          ...ERROR_CATALOG[ErrorCode.FORBIDDEN],
        });
      }
      if (current.version !== command.expectedVersion) {
        throw reportEditConflict(current.version);
      }
      const code = ErrorCode.REPORT_STATUS_INVALID;
      throw new AppError({ code, ...ERROR_CATALOG[code] });
    }

    return detailOnly(await this.getDetail(command.reportId, actor));
  }

  private async cycleScopeOf(business: {
    id: number;
    reportCycleTypeId: number | null;
  }) {
    const reported = await this.repository.findReportedCyclesByYear(
      business.id,
    );
    return cycleScopeWhere(business.reportCycleTypeId, reported);
  }
}

type ReportStepMutationInput = {
  command: ReportStepCommand;
  actor: ReportActor;
  operation: 'saveDraft' | 'complete';
};

function reportEditConflict(currentVersion: number): AppError {
  const code = ErrorCode.REPORT_EDIT_CONFLICT;
  return new AppError({
    code,
    ...ERROR_CATALOG[code],
    details: { currentVersion },
  });
}

function detailOnly(result: ReportDetailResult | ReportDetail): ReportDetail {
  return 'detail' in result ? result.detail : result;
}

export class ReportsStepsService {
  constructor(
    private readonly repository: Pick<
      ReportsRepository,
      'findStepMutationState' | 'applyStepMutation'
    >,
    private readonly handoff: ReportDetailReader,
  ) {}

  saveStepDraft(
    command: ReportStepCommand,
    actor: ReportActor,
  ): Promise<ReportDetail> {
    return this.mutate({ command, actor, operation: 'saveDraft' });
  }

  completeStep(
    command: ReportStepCommand,
    actor: ReportActor,
  ): Promise<ReportDetail> {
    return this.mutate({ command, actor, operation: 'complete' });
  }

  private async mutate(input: ReportStepMutationInput): Promise<ReportDetail> {
    const { actor, command } = input;
    const ownBusinessOnly = isBusinessActor(actor);
    const now = new Date();
    await this.checkPreconditions(input, ownBusinessOnly, now);

    const applied = await this.repository.applyStepMutation(input, now);
    if (applied.status !== 'applied') {
      const currentVersion = await this.checkPreconditions(
        input,
        ownBusinessOnly,
        now,
      );
      if (currentVersion === command.expectedVersion) {
        const code = ErrorCode.CONFLICT;
        throw new AppError({ code, ...ERROR_CATALOG[code] });
      }
      throw reportEditConflict(currentVersion);
    }

    return detailOnly(await this.handoff.getDetail(command.reportId, actor));
  }

  private async checkPreconditions(
    { command, actor, operation }: ReportStepMutationInput,
    ownBusinessOnly: boolean,
    now: Date,
  ): Promise<number> {
    const report = await this.repository.findStepMutationState(
      command.reportId,
      actor,
    );
    if (report === null) throw reportNotFound();
    if (report === 'forbidden') {
      throw new AppError({
        code: ErrorCode.FORBIDDEN,
        ...ERROR_CATALOG[ErrorCode.FORBIDDEN],
      });
    }
    if (
      !EDITABLE_REPORT_STATUSES.includes(
        report.status as (typeof EDITABLE_REPORT_STATUSES)[number],
      )
    ) {
      throw new AppError({
        code: ErrorCode.REPORT_IMMUTABLE,
        ...ERROR_CATALOG[ErrorCode.REPORT_IMMUTABLE],
      });
    }

    const { period } = report;
    if (
      period.archivedAt ||
      !period.submissionDeadline ||
      period.startDate > reportCalendarDate(now) ||
      (ownBusinessOnly && period.submissionDeadline < now)
    ) {
      throw new AppError({
        code: ErrorCode.PERIOD_NOT_ELIGIBLE,
        ...ERROR_CATALOG[ErrorCode.PERIOD_NOT_ELIGIBLE],
      });
    }
    if (report.version !== command.expectedVersion) {
      throw reportEditConflict(report.version);
    }

    const statusByKey = new Map(
      report.stepProgress.map(({ stepKey, status }) => [stepKey, status]),
    );
    const currentIndex = REPORT_STEPS.findIndex(
      ({ internalKey }) => statusByKey.get(internalKey) === 'draft',
    );
    const requestedIndex = REPORT_STEPS.findIndex(
      ({ publicKey }) => publicKey === command.stepKey,
    );
    const requestedStep = REPORT_STEPS[requestedIndex];
    if (!requestedStep)
      throw new Error(`Missing report step ${command.stepKey}.`);
    if (currentIndex !== -1 && requestedIndex > currentIndex) {
      throw new AppError({
        code: ErrorCode.STEP_ORDER_CONFLICT,
        ...ERROR_CATALOG[ErrorCode.STEP_ORDER_CONFLICT],
      });
    }
    if (
      operation === 'saveDraft' &&
      statusByKey.get(requestedStep.internalKey) === 'completed'
    ) {
      throw new AppError({
        code: ErrorCode.STEP_ALREADY_COMPLETED,
        ...ERROR_CATALOG[ErrorCode.STEP_ALREADY_COMPLETED],
      });
    }

    return report.version;
  }
}
