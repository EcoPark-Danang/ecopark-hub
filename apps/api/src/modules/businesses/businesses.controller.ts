import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiExtraModels,
  ApiOkResponse,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';

import type { Request } from 'express';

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
  BUSINESS_INVITATION_FILTERS,
  BUSINESS_QUERY_LIMITS,
} from './businesses.constants.js';
import { BUSINESS_MESSAGES } from './businesses.messages.js';
import { BusinessesService } from './businesses.service.js';
import {
  BusinessDetailResponseDto,
  BusinessOverviewResponseDto,
  CreateBusinessRequestDto,
  SendInvitationRequestDto,
  UpdateBusinessRequestDto,
} from './businesses.swagger.js';
import {
  type BusinessesQueryDto,
  businessesQuerySchema,
} from './dto/businesses-query.dto.js';
import {
  type CreateBusinessDto,
  createBusinessSchema,
} from './dto/create-business.dto.js';
import {
  type SendInvitationDto,
  sendInvitationSchema,
} from './dto/send-invitation.dto.js';
import {
  type UpdateBusinessDto,
  updateBusinessSchema,
} from './dto/update-business.dto.js';

type AuthenticatedRequest = Request & {
  user?: { sub?: number; role?: string };
};

type Actor = { id: number; role: string };

@Controller('businesses')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiTags('businesses')
@ApiExtraModels(
  CreateBusinessRequestDto,
  UpdateBusinessRequestDto,
  BusinessDetailResponseDto,
  BusinessOverviewResponseDto,
)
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
  async create(
    @Req() request: AuthenticatedRequest,
    @Body({ schema: createBusinessSchema }) input: CreateBusinessDto,
  ) {
    return envelope(
      await this.businesses.create(input, this.requireActor(request).id),
    );
  }

  @Get()
  @Roles('admin', 'data_entry', 'officer', 'viewer')
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({
    name: 'zoneId',
    required: false,
    type: Number,
    minimum: BUSINESS_QUERY_LIMITS.minId,
  })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: BUSINESS_INVITATION_FILTERS,
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    minimum: BUSINESS_QUERY_LIMITS.minPage,
    default: BUSINESS_QUERY_LIMITS.defaultPage,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    minimum: BUSINESS_QUERY_LIMITS.minLimit,
    maximum: BUSINESS_QUERY_LIMITS.maxLimit,
    default: BUSINESS_QUERY_LIMITS.defaultLimit,
  })
  async findAll(
    @Query({ schema: businessesQuerySchema }) query: BusinessesQueryDto,
  ) {
    const result = await this.businesses.findAll(query);
    const { pagination, ...data } = result;
    return envelope(data, { pagination });
  }

  @Get(':id/overview')
  @Roles('admin', 'officer', 'viewer')
  @ApiOkResponse({ type: BusinessOverviewResponseDto })
  async getOverview(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseIntPipe) businessId: number,
  ) {
    return envelope(
      await this.businesses.getOverview(businessId, this.requireActor(request)),
    );
  }

  @Get(':id')
  @Roles('admin', 'data_entry', 'officer', 'viewer', 'business')
  @ApiOkResponse({ type: BusinessDetailResponseDto })
  async getById(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseIntPipe) businessId: number,
  ) {
    return envelope(
      await this.businesses.getById(businessId, this.requireActor(request)),
    );
  }

  @Post(':id/invitation')
  @Roles('admin')
  @ApiBody({ type: SendInvitationRequestDto, required: false })
  @ApiErrorResponse({
    status: 409,
    code: ErrorCode.CONFLICT,
    description: BUSINESS_MESSAGES.invitationEmailLocked,
  })
  async invite(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseIntPipe) businessId: number,
    @Body({ schema: sendInvitationSchema }) input: SendInvitationDto,
  ) {
    return envelope(
      await this.businesses.invite(
        businessId,
        this.requireActor(request).id,
        input,
      ),
    );
  }

  @Patch(':id')
  @Roles('admin', 'data_entry')
  @ApiBody({ type: UpdateBusinessRequestDto })
  @ApiErrorResponse({
    status: 409,
    code: ErrorCode.CYCLE_LOCKED_FOR_YEAR,
    description: ERROR_CATALOG.CYCLE_LOCKED_FOR_YEAR.message,
  })
  async update(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseIntPipe) businessId: number,
    @Body({ schema: updateBusinessSchema }) input: UpdateBusinessDto,
  ) {
    const actor = this.requireActor(request);
    return envelope(
      await this.businesses.update(businessId, input, actor.id, actor.role),
    );
  }

  @Delete(':id')
  @Roles('admin')
  async remove(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseIntPipe) businessId: number,
  ) {
    return envelope(
      await this.businesses.remove(businessId, this.requireActor(request).id),
    );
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
