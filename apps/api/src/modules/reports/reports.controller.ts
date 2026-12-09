import {
  Body,
  Controller,
  Get,
  Headers,
  HttpStatus,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiExtraModels,
  ApiHeader,
  ApiOkResponse,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';

import type { Request, Response } from 'express';

import {
  ERROR_CATALOG,
  REPORT_STATUS_VALUES,
  REPORT_STEP_KEYS,
  type ReportReviewQueueQuery,
  reportReviewQueueQuerySchema,
} from '@ecopark-hub/api-contract';

import { JwtAuthGuard } from '@shared/auth/jwt-auth.guard.js';
import { Roles } from '@shared/auth/roles.decorator.js';
import { RolesGuard } from '@shared/auth/roles.guard.js';
import { envelope } from '@shared/dto/api-response.js';
import { AppError } from '@shared/errors/app-error.js';
import { ErrorCode } from '@shared/errors/error-code.js';
import {
  ApiCommonErrorResponses,
  ApiErrorResponse,
} from '@shared/swagger/api-error-response.decorator.js';

import {
  type CreateReportDraftDto,
  createReportDraftSchema,
} from './dto/create-report-draft.dto.js';
import {
  type ReportDetailParamsDto,
  reportDetailParamsSchema,
} from './dto/report-detail-params.dto.js';
import {
  type ReportReopenCommand,
  parseReportReopenBody,
} from './dto/report-reopen.dto.js';
import {
  type ReportReviewCommand,
  parseReportReviewBody,
} from './dto/report-review.dto.js';
import {
  type ReportStepCommand,
  parseReportStepBody,
} from './dto/report-step-command.dto.js';
import {
  type ReportStepRouteDto,
  parseReportStepIfMatch,
  reportStepRouteSchema,
} from './dto/report-step-route.dto.js';
import {
  type ReportSubmitCommand,
  parseReportSubmitBody,
} from './dto/report-submit.dto.js';
import {
  type ReportsHistoryQueryDto,
  reportHistoryQuerySchema,
} from './dto/reports-history-query.dto.js';
import {
  type ReportsSetupQueryDto,
  reportsSetupQuerySchema,
} from './dto/reports-setup-query.dto.js';
import { REPORT_READER_ROLES } from './reports.constants.js';
import { REPORT_MESSAGES } from './reports.messages.js';
import { ReportsService, ReportsStepsService } from './reports.service.js';
import {
  CreateReportDraftRequestDto,
  ReportDetailResponseDto,
  ReportDraftResponseDto,
  ReportHistoryResponseDto,
  ReportReopenRequestDto,
  ReportReviewQueueResponseDto,
  ReportReviewRequestDto,
  ReportSubmitRequestDto,
} from './reports.swagger.js';
import {
  validateCompletePayload,
  validateDraftPayload,
} from './steps/report-step-registry.js';

type AuthenticatedRequest = Request & {
  user?: { sub?: number; role?: string };
};

type Actor = { id: number; role: string };

@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiTags('reports')
@ApiExtraModels(
  CreateReportDraftRequestDto,
  ReportReopenRequestDto,
  ReportReviewQueueResponseDto,
  ReportReviewRequestDto,
  ReportSubmitRequestDto,
  ReportDraftResponseDto,
  ReportHistoryResponseDto,
)
@ApiBearerAuth('accessToken')
@ApiCommonErrorResponses()
@ApiErrorResponse({
  status: 401,
  code: ErrorCode.UNAUTHORIZED,
  description: ERROR_CATALOG.UNAUTHORIZED.message,
})
export class ReportsController {
  constructor(
    @Inject(ReportsService) private readonly reports: ReportsService,
    @Inject(ReportsStepsService)
    private readonly reportSteps?: ReportsStepsService,
  ) {}

  @Get('setup')
  @Roles('business', 'admin', 'data_entry', 'officer')
  @ApiQuery({ name: 'businessId', required: false, type: Number, minimum: 1 })
  async getSetup(
    @Req() request: AuthenticatedRequest,
    @Query({ schema: reportsSetupQuerySchema }) query: ReportsSetupQueryDto,
  ) {
    const actor = this.requireActor(request);
    return envelope(await this.reports.getSetup(query, actor));
  }

  @Get('review-queue')
  @Roles('admin', 'officer')
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    minimum: 1,
    default: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    minimum: 1,
    maximum: 100,
    default: 20,
  })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'businessId', required: false, type: Number, minimum: 1 })
  @ApiQuery({
    name: 'submittedFrom',
    required: false,
    type: String,
    format: 'date-time',
  })
  @ApiQuery({
    name: 'submittedTo',
    required: false,
    type: String,
    format: 'date-time',
  })
  @ApiOkResponse({
    description: 'Reports waiting for a review decision.',
    type: ReportReviewQueueResponseDto,
  })
  async listReviewQueue(
    @Req() request: AuthenticatedRequest,
    @Query({ schema: reportReviewQueueQuerySchema })
    query: ReportReviewQueueQuery,
  ) {
    const actor = this.requireActor(request);
    const { pagination, ...data } = await this.reports.listReviewQueue(
      query,
      actor,
    );
    return envelope(data, { pagination });
  }

  @Get('history')
  @Roles('business', 'admin', 'data_entry', 'officer')
  @ApiQuery({ name: 'page', required: false, type: Number, minimum: 1 })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    minimum: 1,
    maximum: 100,
  })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: [...REPORT_STATUS_VALUES],
  })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'hasNewComments', required: false, type: Boolean })
  @ApiQuery({ name: 'businessId', required: false, type: Number, minimum: 1 })
  @ApiOkResponse({
    description: 'Creator-scoped report history.',
    type: ReportHistoryResponseDto,
  })
  async listHistory(
    @Req() request: AuthenticatedRequest,
    @Query({ schema: reportHistoryQuerySchema }) query: ReportsHistoryQueryDto,
  ) {
    const actor = this.requireActor(request);
    const result = await this.reports.listHistory(query, actor);
    return envelope(result.data, { pagination: result.pagination });
  }

  // Keep below the static GET routes, otherwise it captures `/reports/setup`.
  @Get(':reportId')
  @Roles(...REPORT_READER_ROLES)
  @ApiParam({
    name: 'reportId',
    schema: { type: 'integer', minimum: 1, maximum: 2_147_483_647 },
  })
  @ApiOkResponse({
    description: 'Report values and progress.',
    type: ReportDetailResponseDto,
  })
  @ApiErrorResponse({
    status: 404,
    code: ErrorCode.NOT_FOUND,
    description: REPORT_MESSAGES.notFound,
  })
  async getDetail(
    @Req() request: AuthenticatedRequest,
    @Param({ schema: reportDetailParamsSchema })
    { reportId }: ReportDetailParamsDto,
  ) {
    const actor = this.requireActor(request);
    const { detail, discardedDrafts } = await this.reports.getDetail(
      reportId,
      actor,
    );
    return envelope(
      detail,
      discardedDrafts.length > 0 ? { discardedDrafts } : undefined,
    );
  }

  @Post('drafts')
  @Roles('business', 'admin', 'data_entry', 'officer')
  @ApiBody({ type: CreateReportDraftRequestDto })
  @ApiCreatedResponse({
    description: 'Draft created.',
    type: ReportDraftResponseDto,
  })
  @ApiOkResponse({
    description: 'Existing editable report resumed.',
    type: ReportDraftResponseDto,
  })
  @ApiConflictResponse({
    description:
      'The reporting period is ineligible or the report is immutable.',
    content: {
      'application/json': {
        examples: {
          PERIOD_NOT_ELIGIBLE: {
            value: {
              error: {
                code: ErrorCode.PERIOD_NOT_ELIGIBLE,
                message: ERROR_CATALOG.PERIOD_NOT_ELIGIBLE.message,
              },
            },
          },
          REPORT_IMMUTABLE: {
            value: {
              error: {
                code: ErrorCode.REPORT_IMMUTABLE,
                message: ERROR_CATALOG.REPORT_IMMUTABLE.message,
              },
            },
          },
        },
      },
    },
  })
  async createDraft(
    @Req() request: AuthenticatedRequest,
    @Body({ schema: createReportDraftSchema }) input: CreateReportDraftDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const actor = this.requireActor(request);
    const { created, summary } = await this.reports.createOrResumeDraft(
      input,
      actor,
    );
    response.status(created ? HttpStatus.CREATED : HttpStatus.OK);
    return envelope(summary);
  }

  @Patch(':reportId/steps/:stepKey')
  @Roles('business', 'admin', 'data_entry', 'officer')
  @ApiParam({
    name: 'reportId',
    schema: { type: 'integer', minimum: 1, maximum: 2_147_483_647 },
  })
  @ApiParam({
    name: 'stepKey',
    enum: [...REPORT_STEP_KEYS],
    example: 'general-production',
  })
  @ApiHeader({
    name: 'If-Match',
    required: true,
    example: '"1"',
    description: 'Current report version used for optimistic concurrency.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['data'],
      additionalProperties: false,
      properties: { data: { type: 'object', additionalProperties: true } },
    },
  })
  @ApiOkResponse({
    description: 'Draft saved and full report detail returned.',
    schema: { type: 'object', properties: { data: { type: 'object' } } },
  })
  async saveStepDraft(
    @Param() rawParams: ReportStepRouteDto,
    @Body() rawBody: unknown,
    @Headers('if-match') ifMatch: string | undefined,
    @Req() request: AuthenticatedRequest,
  ) {
    const params = reportStepRouteSchema.parse(rawParams);
    const body = parseReportStepBody(
      rawBody,
      Buffer.byteLength(JSON.stringify(rawBody) ?? '', 'utf8'),
    );
    const command: ReportStepCommand = {
      ...params,
      ...body,
      data: validateDraftPayload(params.stepKey, body.data),
      expectedVersion: parseReportStepIfMatch(ifMatch),
    };
    const actor = this.requireActor(request);
    const service =
      this.reportSteps ?? (this.reports as unknown as ReportsStepsService);
    return envelope(await service.saveStepDraft(command, actor));
  }

  @Post(':reportId/steps/:stepKey/complete')
  @Roles('business', 'admin', 'data_entry', 'officer')
  @ApiParam({
    name: 'reportId',
    schema: { type: 'integer', minimum: 1, maximum: 2_147_483_647 },
  })
  @ApiParam({
    name: 'stepKey',
    enum: [...REPORT_STEP_KEYS],
    example: 'general-production',
  })
  @ApiHeader({
    name: 'If-Match',
    required: true,
    example: '"1"',
    description: 'Current report version used for optimistic concurrency.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['data'],
      additionalProperties: false,
      properties: { data: { type: 'object', additionalProperties: true } },
    },
  })
  @ApiOkResponse({
    description: 'Step completed and full report detail returned.',
    schema: { type: 'object', properties: { data: { type: 'object' } } },
  })
  async completeStep(
    @Param() rawParams: ReportStepRouteDto,
    @Body() rawBody: unknown,
    @Headers('if-match') ifMatch: string | undefined,
    @Req() request: AuthenticatedRequest,
  ) {
    const params = reportStepRouteSchema.parse(rawParams);
    const body = parseReportStepBody(
      rawBody,
      Buffer.byteLength(JSON.stringify(rawBody) ?? '', 'utf8'),
    );
    const command: ReportStepCommand = {
      ...params,
      ...body,
      data: validateCompletePayload(params.stepKey, body.data),
      expectedVersion: parseReportStepIfMatch(ifMatch),
    };
    const actor = this.requireActor(request);
    const service =
      this.reportSteps ?? (this.reports as unknown as ReportsStepsService);
    return envelope(await service.completeStep(command, actor));
  }

  @Post(':reportId/submit')
  @Roles('business', 'admin', 'data_entry', 'officer')
  @ApiParam({
    name: 'reportId',
    schema: { type: 'integer', minimum: 1, maximum: 2_147_483_647 },
  })
  @ApiHeader({
    name: 'If-Match',
    required: true,
    example: '"6"',
    description: 'Current report version used for optimistic concurrency.',
  })
  @ApiErrorResponse({
    status: 428,
    code: ErrorCode.PRECONDITION_REQUIRED,
    description: ERROR_CATALOG.PRECONDITION_REQUIRED.message,
  })
  @ApiBody({ type: ReportSubmitRequestDto })
  @ApiOkResponse({
    description: 'Report submitted and full report detail returned.',
    type: ReportDetailResponseDto,
  })
  async submitReport(
    @Param() rawParams: ReportDetailParamsDto,
    @Body() rawBody: unknown,
    @Headers('if-match') ifMatch: string | undefined,
    @Req() request: AuthenticatedRequest,
  ) {
    const { reportId } = reportDetailParamsSchema.parse(rawParams);
    const body = parseReportSubmitBody(rawBody);
    const command: ReportSubmitCommand = {
      reportId,
      ...body,
      expectedVersion: parseReportStepIfMatch(ifMatch),
    };
    const actor = this.requireActor(request);
    return envelope(await this.reports.submitReport(command, actor));
  }

  @Post(':reportId/review')
  @Roles('admin', 'officer')
  @ApiParam({
    name: 'reportId',
    schema: { type: 'integer', minimum: 1, maximum: 2_147_483_647 },
  })
  @ApiHeader({
    name: 'If-Match',
    required: true,
    example: '"7"',
    description: 'Current report version used for optimistic concurrency.',
  })
  @ApiErrorResponse({
    status: 428,
    code: ErrorCode.PRECONDITION_REQUIRED,
    description: ERROR_CATALOG.PRECONDITION_REQUIRED.message,
  })
  @ApiErrorResponse({
    status: 400,
    code: ErrorCode.VALIDATION_ERROR,
    description: ERROR_CATALOG.VALIDATION_ERROR.message,
  })
  @ApiErrorResponse({
    status: 403,
    code: ErrorCode.FORBIDDEN,
    description: ERROR_CATALOG.FORBIDDEN.message,
  })
  @ApiErrorResponse({
    status: 404,
    code: ErrorCode.NOT_FOUND,
    description: REPORT_MESSAGES.notFound,
  })
  @ApiErrorResponse({
    status: 409,
    code: ErrorCode.REPORT_STATUS_INVALID,
    description: ERROR_CATALOG.REPORT_STATUS_INVALID.message,
  })
  @ApiErrorResponse({
    status: 412,
    code: ErrorCode.REPORT_EDIT_CONFLICT,
    description: ERROR_CATALOG.REPORT_EDIT_CONFLICT.message,
  })
  @ApiBody({ type: ReportReviewRequestDto })
  @ApiCreatedResponse({
    description:
      'Report review decision applied and full report detail returned.',
    type: ReportDetailResponseDto,
  })
  async reviewReport(
    @Param() rawParams: ReportDetailParamsDto,
    @Body() rawBody: unknown,
    @Headers('if-match') ifMatch: string | undefined,
    @Req() request: AuthenticatedRequest,
  ) {
    const { reportId } = reportDetailParamsSchema.parse(rawParams);
    const body = parseReportReviewBody(rawBody);
    const command: ReportReviewCommand = {
      reportId,
      ...body,
      expectedVersion: parseReportStepIfMatch(ifMatch),
    };
    const actor = this.requireActor(request);
    return envelope(await this.reports.reviewReport(command, actor));
  }

  @Post(':reportId/reopen')
  @Roles('admin')
  @ApiParam({
    name: 'reportId',
    schema: { type: 'integer', minimum: 1, maximum: 2_147_483_647 },
  })
  @ApiHeader({
    name: 'If-Match',
    required: true,
    example: '"7"',
    description: 'Current report version used for optimistic concurrency.',
  })
  @ApiErrorResponse({
    status: 428,
    code: ErrorCode.PRECONDITION_REQUIRED,
    description: ERROR_CATALOG.PRECONDITION_REQUIRED.message,
  })
  @ApiBody({ type: ReportReopenRequestDto })
  @ApiCreatedResponse({
    description: 'Approved report reopened and full report detail returned.',
    type: ReportDetailResponseDto,
  })
  async reopenReport(
    @Param() rawParams: ReportDetailParamsDto,
    @Body() rawBody: unknown,
    @Headers('if-match') ifMatch: string | undefined,
    @Req() request: AuthenticatedRequest,
  ) {
    const { reportId } = reportDetailParamsSchema.parse(rawParams);
    const body = parseReportReopenBody(rawBody);
    const command: ReportReopenCommand = {
      reportId,
      ...body,
      expectedVersion: parseReportStepIfMatch(ifMatch),
    };
    const actor = this.requireActor(request);
    return envelope(await this.reports.reopenReport(command, actor));
  }

  private requireActor(request: AuthenticatedRequest): Actor {
    const actorId = request.user?.sub;
    const role = request.user?.role;
    if (!actorId || !role) {
      throw new AppError({
        code: ErrorCode.UNAUTHORIZED,
        message: ERROR_CATALOG.UNAUTHORIZED.message,
        status: 401,
      });
    }
    return { id: actorId, role };
  }
}
