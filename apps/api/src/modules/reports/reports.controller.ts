import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Inject,
  Param,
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
  ApiOkResponse,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';

import type { Request, Response } from 'express';

import { ERROR_CATALOG } from '@ecopark-hub/api-contract';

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
  type ReportsSetupQueryDto,
  reportsSetupQuerySchema,
} from './dto/reports-setup-query.dto.js';
import { REPORT_READER_ROLES } from './reports.constants.js';
import { REPORT_MESSAGES } from './reports.messages.js';
import { ReportsService } from './reports.service.js';
import {
  CreateReportDraftRequestDto,
  ReportDetailResponseDto,
  ReportDraftResponseDto,
} from './reports.swagger.js';

type AuthenticatedRequest = Request & {
  user?: { sub?: number; role?: string };
};

type Actor = { id: number; role: string };

@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiTags('reports')
@ApiExtraModels(CreateReportDraftRequestDto, ReportDraftResponseDto)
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
  ) {}

  @Get('setup')
  @Roles('business', 'data_entry', 'officer')
  @ApiQuery({ name: 'businessId', required: false, type: Number, minimum: 1 })
  async getSetup(
    @Req() request: AuthenticatedRequest,
    @Query({ schema: reportsSetupQuerySchema }) query: ReportsSetupQueryDto,
  ) {
    const actor = this.requireActor(request);
    return envelope(await this.reports.getSetup(query, actor));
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
  @Roles('business', 'data_entry', 'officer')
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
