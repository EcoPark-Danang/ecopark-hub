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
} from '@nestjs/swagger';

import type { Request } from 'express';
import { z } from 'zod';

import {
  type BusinessReportHistoryQuery,
  ERROR_CATALOG,
  REPORT_STATUS_VALUES,
  businessReportHistoryQuerySchema,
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

import { ReportsService } from './reports.service.js';
import { ReportHistoryResponseDto } from './reports.swagger.js';

const businessReportHistoryParamsSchema = z.strictObject({
  businessId: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(z.int32().positive()),
});

type AuthenticatedRequest = Request & {
  user?: { sub?: number; role?: string };
};

type Actor = { id: number; role: string };

@Controller('businesses')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiTags('reports')
@ApiExtraModels(ReportHistoryResponseDto)
@ApiBearerAuth('accessToken')
@ApiCommonErrorResponses()
@ApiErrorResponse({
  status: 401,
  code: ErrorCode.UNAUTHORIZED,
  description: ERROR_CATALOG.UNAUTHORIZED.message,
})
export class BusinessReportHistoryController {
  constructor(
    @Inject(ReportsService) private readonly reports: ReportsService,
  ) {}

  @Get(':businessId/report-history')
  @Roles('admin', 'officer', 'viewer')
  @ApiParam({
    name: 'businessId',
    schema: { type: 'integer', minimum: 1, maximum: 2_147_483_647 },
  })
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
  @ApiOkResponse({
    description: 'Business-scoped report history.',
    type: ReportHistoryResponseDto,
  })
  async listHistory(
    @Req() request: AuthenticatedRequest,
    @Param({ schema: businessReportHistoryParamsSchema })
    params: {
      businessId: number;
    },
    @Query({ schema: businessReportHistoryQuerySchema })
    query: BusinessReportHistoryQuery,
  ) {
    const actor = this.requireActor(request);
    const result = await this.reports.listBusinessHistory(
      query,
      params.businessId,
      actor,
    );
    return envelope(result.data, { pagination: result.pagination });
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
