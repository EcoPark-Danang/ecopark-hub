import {
  Controller,
  Get,
  Inject,
  Param,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiExtraModels,
  ApiOkResponse,
  ApiParam,
  ApiQuery,
  ApiTags,
  getSchemaPath,
} from '@nestjs/swagger';

import type { Request } from 'express';

import {
  ERROR_CATALOG,
  REPORT_CYCLE_TYPES,
  REPORT_PERIOD_STATUS_VALUES,
  type ReportPeriodListQuery,
  type ReportPeriodStatsQuery,
  reportPeriodListQuerySchema,
  reportPeriodStatsQuerySchema,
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

import { ReportPeriodsService } from './report-periods.service.js';
import {
  ReportPeriodResponseDto,
  ReportPeriodStatsResponseDto,
} from './report-periods.swagger.js';

type AuthenticatedRequest = Request & {
  user?: { sub?: number; role?: string };
};

const MAX_POSTGRES_INT = 2_147_483_647;

@Controller('report-periods')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiTags('report-periods')
@ApiExtraModels(ReportPeriodResponseDto, ReportPeriodStatsResponseDto)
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
}
