import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiQuery, ApiTags } from '@nestjs/swagger';

import type { Request } from 'express';
import { z } from 'zod';

import { ERROR_CATALOG } from '@ecopark-hub/api-contract';

import { JwtAuthGuard } from '@shared/auth/jwt-auth.guard.js';
import { Roles } from '@shared/auth/roles.decorator.js';
import { RolesGuard } from '@shared/auth/roles.guard.js';
import { envelope } from '@shared/dto/api-response.js';
import { ErrorCode } from '@shared/errors/error-code.js';
import { offsetPaginationQuerySchema } from '@shared/pagination/pagination-query.dto.js';
import {
  ApiCommonErrorResponses,
  ApiErrorResponse,
} from '@shared/swagger/api-error-response.decorator.js';

import { BusinessesService } from './businesses.service.js';
import { CreateBusinessRequestDto } from './businesses.swagger.js';

const businessSchema = z.object({
  name: z.string().trim().min(2),
  taxCode: z.string().regex(/^\d{10}(-\d{3})?$/),
  email: z.email(),
  phone: z.string().min(1),
  address: z.string().min(1),
  zoneId: z.number().int().positive(),
  operatingStatus: z.enum(['active', 'temporarily_closed', 'closed']),
  isFdi: z.boolean().optional(),
  reportCycleTypeId: z.number().int().positive().optional(),
});

type AuthenticatedRequest = Request & { user?: { sub?: number } };

@Controller('businesses')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiTags('businesses')
@ApiBearerAuth('accessToken')
@ApiCommonErrorResponses()
@ApiErrorResponse({
  status: 401,
  code: ErrorCode.UNAUTHORIZED,
  description: ERROR_CATALOG.UNAUTHORIZED.message,
})
export class BusinessesController {
  constructor(
    @Inject(BusinessesService) private readonly businesses: BusinessesService,
  ) {}

  @Post()
  @Roles('admin', 'data_entry')
  @ApiBody({ type: CreateBusinessRequestDto })
  async create(@Req() request: AuthenticatedRequest, @Body() input: unknown) {
    const actorId = request.user?.sub;
    if (!actorId) {
      throw new Error('Authenticated user is missing.');
    }
    return envelope(
      await this.businesses.create(businessSchema.parse(input), actorId),
    );
  }

  @Get()
  @Roles('admin', 'data_entry', 'officer', 'viewer')
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'zoneId', required: false, type: Number, minimum: 1 })
  @ApiQuery({ name: 'status', required: false, type: String })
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
  async findAll(
    @Query('search') search?: string,
    @Query('zoneId') zoneId?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const result = await this.businesses.findAll({
      search,
      zoneId: zoneId ? Number(zoneId) : undefined,
      status,
      ...offsetPaginationQuerySchema.parse({ page, limit }),
    });
    const { pagination, ...data } = result;
    return envelope(data, { pagination });
  }

  @Post(':id/invitation')
  @Roles('admin')
  async invite(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseIntPipe) businessId: number,
  ) {
    const actorId = request.user?.sub;
    if (!actorId) {
      throw new Error('Authenticated user is missing.');
    }
    return envelope(await this.businesses.invite(businessId, actorId));
  }
}
