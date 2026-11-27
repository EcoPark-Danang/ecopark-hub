import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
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
  ApiCreatedResponse,
  ApiExtraModels,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiParam,
  ApiQuery,
  ApiTags,
  getSchemaPath,
} from '@nestjs/swagger';

import type { Request, Response } from 'express';
import { z } from 'zod';

import {
  type ArchiveReportPeriodRequest,
  type CreateReportPeriodRequest,
  ERROR_CATALOG,
  type GenerateReportPeriodsRequest,
  REPORT_CYCLE_TYPES,
  REPORT_PERIOD_STATUS_VALUES,
  type ReportPeriodListQuery,
  type ReportPeriodStatsQuery,
  type UpdateReportPeriodRequest,
  archiveReportPeriodRequestSchema,
  createReportPeriodRequestSchema,
  generateReportPeriodsRequestSchema,
  reportPeriodListQuerySchema,
  reportPeriodStatsQuerySchema,
  updateReportPeriodRequestSchema,
} from '@ecopark-hub/api-contract';

import type { UserRole } from '@generated/prisma/client.js';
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
  type ReportPeriodActor,
  ReportPeriodsService,
} from './report-periods.service.js';
import {
  ArchiveReportPeriodRequestDto,
  CreateReportPeriodRequestDto,
  GenerateReportPeriodsRequestDto,
  GenerateReportPeriodsResponseDto,
  ReportCycleTypeOptionResponseDto,
  ReportPeriodResponseDto,
  ReportPeriodStatsResponseDto,
  UpdateReportPeriodRequestDto,
} from './report-periods.swagger.js';

type AuthenticatedRequest = Request & {
  user?: { sub?: number; role?: string };
};

// A body-less POST leaves req.body undefined; the reason is optional.
const archiveBodySchema = z.preprocess(
  (body) => body ?? {},
  archiveReportPeriodRequestSchema,
);

const MAX_POSTGRES_INT = 2_147_483_647;

@Controller('report-periods')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiTags('report-periods')
@ApiExtraModels(
  ReportPeriodResponseDto,
  ReportPeriodStatsResponseDto,
  GenerateReportPeriodsResponseDto,
  ReportCycleTypeOptionResponseDto,
)
@ApiBearerAuth('accessToken')
@ApiCommonErrorResponses()
@ApiErrorResponse({
  status: 401,
  code: ErrorCode.UNAUTHORIZED,
  description: ERROR_CATALOG.UNAUTHORIZED.message,
})
export class ReportPeriodsController {
  constructor(
    @Inject(ReportPeriodsService)
    private readonly periods: ReportPeriodsService,
  ) {}

  @Get()
  @Roles('admin', 'officer', 'data_entry', 'viewer')
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: REPORT_PERIOD_STATUS_VALUES,
  })
  @ApiQuery({ name: 'cycleType', required: false, enum: REPORT_CYCLE_TYPES })
  @ApiQuery({
    name: 'year',
    required: false,
    type: Number,
    minimum: 2000,
    maximum: 2100,
  })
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
  @ApiOkResponse({
    schema: {
      properties: {
        data: {
          type: 'array',
          items: { $ref: getSchemaPath(ReportPeriodResponseDto) },
        },
      },
    },
  })
  async list(
    @Req() request: AuthenticatedRequest,
    @Query({ schema: reportPeriodListQuerySchema })
    query: ReportPeriodListQuery,
  ) {
    const { items, pagination } = await this.periods.list(
      query,
      this.requireRole(request),
    );
    return envelope(items, { pagination });
  }

  @Get('stats')
  @Roles('admin', 'officer', 'data_entry', 'viewer')
  @ApiQuery({ name: 'cycleType', required: false, enum: REPORT_CYCLE_TYPES })
  @ApiQuery({
    name: 'year',
    required: false,
    type: Number,
    minimum: 2000,
    maximum: 2100,
  })
  @ApiOkResponse({
    schema: {
      properties: {
        data: { $ref: getSchemaPath(ReportPeriodStatsResponseDto) },
      },
    },
  })
  async stats(
    @Query({ schema: reportPeriodStatsQuerySchema })
    query: ReportPeriodStatsQuery,
  ) {
    return envelope(await this.periods.stats(query));
  }

  @Get('cycle-types')
  @Roles('admin', 'officer', 'data_entry', 'viewer')
  @ApiOkResponse({
    schema: {
      properties: {
        data: {
          type: 'array',
          items: { $ref: getSchemaPath(ReportCycleTypeOptionResponseDto) },
        },
      },
    },
  })
  async cycleTypes() {
    return envelope(await this.periods.listCycleTypes());
  }

  @Get(':periodId')
  @Roles('admin', 'officer', 'data_entry', 'viewer')
  @ApiParam({ name: 'periodId', type: Number })
  @ApiOkResponse({
    schema: {
      properties: { data: { $ref: getSchemaPath(ReportPeriodResponseDto) } },
    },
  })
  async get(
    @Req() request: AuthenticatedRequest,
    @Param('periodId') periodId: string,
  ) {
    const role = this.requireRole(request);
    return envelope(await this.periods.get(this.parsePeriodId(periodId), role));
  }

  @Post()
  @Roles('admin')
  @ApiBody({ type: CreateReportPeriodRequestDto })
  @ApiCreatedResponse({
    schema: {
      properties: { data: { $ref: getSchemaPath(ReportPeriodResponseDto) } },
    },
  })
  @ApiErrorResponse({
    status: 409,
    code: ErrorCode.PERIOD_OVERLAP,
    description: ERROR_CATALOG.PERIOD_OVERLAP.message,
  })
  async create(
    @Req() request: AuthenticatedRequest,
    @Body({ schema: createReportPeriodRequestSchema })
    input: CreateReportPeriodRequest,
  ) {
    return envelope(
      await this.periods.create(input, this.requireActor(request)),
    );
  }

  @Post('generate')
  @Roles('admin')
  @ApiBody({ type: GenerateReportPeriodsRequestDto })
  @ApiCreatedResponse({
    description: 'At least one period was created.',
    schema: {
      properties: {
        data: { $ref: getSchemaPath(GenerateReportPeriodsResponseDto) },
      },
    },
  })
  @ApiOkResponse({
    description: 'Dry run, or every planned period was skipped.',
    schema: {
      properties: {
        data: { $ref: getSchemaPath(GenerateReportPeriodsResponseDto) },
      },
    },
  })
  @ApiErrorResponse({
    status: 409,
    code: ErrorCode.PERIOD_OVERLAP,
    description: ERROR_CATALOG.PERIOD_OVERLAP.message,
  })
  async generate(
    @Req() request: AuthenticatedRequest,
    @Body({ schema: generateReportPeriodsRequestSchema })
    input: GenerateReportPeriodsRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { status, body } = await this.periods.generate(
      input,
      this.requireActor(request),
    );
    response.status(status);
    return envelope(body);
  }

  @Patch(':periodId')
  @Roles('admin')
  @ApiParam({ name: 'periodId', type: Number })
  @ApiBody({ type: UpdateReportPeriodRequestDto })
  @ApiOkResponse({
    schema: {
      properties: { data: { $ref: getSchemaPath(ReportPeriodResponseDto) } },
    },
  })
  @ApiErrorResponse({
    status: 409,
    code: ErrorCode.PERIOD_IN_USE,
    description: `${ERROR_CATALOG.PERIOD_IN_USE.message} Also PERIOD_OVERLAP or PERIOD_ARCHIVED.`,
  })
  async update(
    @Req() request: AuthenticatedRequest,
    @Param('periodId') periodId: string,
    @Body({ schema: updateReportPeriodRequestSchema })
    input: UpdateReportPeriodRequest,
  ) {
    const actor = this.requireActor(request);
    return envelope(
      await this.periods.update(this.parsePeriodId(periodId), input, actor),
    );
  }

  @Post(':periodId/archive')
  @HttpCode(200)
  @Roles('admin')
  @ApiParam({ name: 'periodId', type: Number })
  @ApiBody({ type: ArchiveReportPeriodRequestDto, required: false })
  @ApiOkResponse({
    schema: {
      properties: { data: { $ref: getSchemaPath(ReportPeriodResponseDto) } },
    },
  })
  @ApiErrorResponse({
    status: 409,
    code: ErrorCode.PERIOD_ARCHIVED,
    description: ERROR_CATALOG.PERIOD_ARCHIVED.message,
  })
  async archive(
    @Req() request: AuthenticatedRequest,
    @Param('periodId') periodId: string,
    @Body({ schema: archiveBodySchema })
    input: ArchiveReportPeriodRequest,
  ) {
    const actor = this.requireActor(request);
    return envelope(
      await this.periods.archive(this.parsePeriodId(periodId), input, actor),
    );
  }

  @Post(':periodId/unarchive')
  @HttpCode(200)
  @Roles('admin')
  @ApiParam({ name: 'periodId', type: Number })
  @ApiOkResponse({
    schema: {
      properties: { data: { $ref: getSchemaPath(ReportPeriodResponseDto) } },
    },
  })
  @ApiErrorResponse({
    status: 409,
    code: ErrorCode.PERIOD_STATUS_INVALID,
    description: `${ERROR_CATALOG.PERIOD_STATUS_INVALID.message} Also PERIOD_OVERLAP.`,
  })
  async unarchive(
    @Req() request: AuthenticatedRequest,
    @Param('periodId') periodId: string,
  ) {
    const actor = this.requireActor(request);
    return envelope(
      await this.periods.unarchive(this.parsePeriodId(periodId), actor),
    );
  }

  @Delete(':periodId')
  @HttpCode(204)
  @Roles('admin')
  @ApiParam({ name: 'periodId', type: Number })
  @ApiNoContentResponse()
  @ApiErrorResponse({
    status: 409,
    code: ErrorCode.PERIOD_IN_USE,
    description: ERROR_CATALOG.PERIOD_IN_USE.message,
  })
  async remove(
    @Req() request: AuthenticatedRequest,
    @Param('periodId') periodId: string,
  ): Promise<void> {
    const actor = this.requireActor(request);
    await this.periods.delete(this.parsePeriodId(periodId), actor);
  }

  // The contract maps malformed ids to NOT_FOUND rather than a validation error.
  private parsePeriodId(raw: string): number {
    const id = /^\d{1,10}$/.test(raw) ? Number(raw) : 0;
    if (id < 1 || id > MAX_POSTGRES_INT) {
      throw new AppError({
        code: ErrorCode.NOT_FOUND,
        message: 'Report period not found.',
        status: 404,
      });
    }
    return id;
  }

  private requireRole(request: AuthenticatedRequest): UserRole {
    const role = request.user?.role;
    if (!role) {
      throw new AppError({
        code: ErrorCode.UNAUTHORIZED,
        message: ERROR_CATALOG.UNAUTHORIZED.message,
        status: 401,
      });
    }
    return role as UserRole;
  }

  private requireActor(request: AuthenticatedRequest): ReportPeriodActor {
    const id = request.user?.sub;
    if (!id) {
      throw new AppError({
        code: ErrorCode.UNAUTHORIZED,
        message: ERROR_CATALOG.UNAUTHORIZED.message,
        status: 401,
      });
    }
    return { id, role: this.requireRole(request) };
  }
}
