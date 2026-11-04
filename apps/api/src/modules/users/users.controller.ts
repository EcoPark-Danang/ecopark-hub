import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  ParseIntPipe,
  Patch,
  Post,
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

import { UsersService } from './users.service.js';
import { CreateUserRequestDto, UpdateUserRequestDto } from './users.swagger.js';

const createUserSchema = z.object({
  email: z.email(),
  fullName: z.string().trim().min(2).max(200),
  role: z.enum(['admin', 'officer', 'viewer', 'data_entry']),
  phone: z.string().trim().min(8).max(30).optional(),
});
const updateUserSchema = z
  .object({
    fullName: z.string().trim().min(2).max(200),
    phone: z.string().trim().min(8).max(30).nullable(),
    role: z.enum(['officer', 'viewer', 'data_entry']).optional(),
  })
  .strict();
type AuthenticatedRequest = Request & { user?: { sub?: number } };

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
@ApiTags('users')
@ApiBearerAuth('accessToken')
@ApiCommonErrorResponses()
@ApiErrorResponse({
  status: 401,
  code: ErrorCode.UNAUTHORIZED,
  description: ERROR_CATALOG.UNAUTHORIZED.message,
})
export class UsersController {
  constructor(@Inject(UsersService) private readonly users: UsersService) {}

  @Get()
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'role', required: false, type: String })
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
  findAll(@Req() request: Request) {
    const url = new URL(
      `${request.protocol}://${request.get('host')}${request.originalUrl}`,
    );
    const search = url.searchParams.get('search');
    const role = url.searchParams.get('role');
    const status = url.searchParams.get('status');
    const pagination = offsetPaginationQuerySchema.parse({
      page: url.searchParams.get('page') ?? undefined,
      limit: url.searchParams.get('limit') ?? undefined,
    });
    return this.users
      .findAll({
        ...(search ? { search } : {}),
        ...(role ? { role } : {}),
        ...(status ? { status } : {}),
        ...pagination,
      })
      .then(({ pagination: meta, ...data }) =>
        envelope(data, { pagination: meta }),
      );
  }

  @Post()
  @ApiBody({ type: CreateUserRequestDto })
  create(@Req() request: AuthenticatedRequest, @Body() input: unknown) {
    const actorId = request.user?.sub;
    if (!actorId) throw new Error('Authenticated user is missing.');
    return this.users
      .create(createUserSchema.parse(input), actorId)
      .then(envelope);
  }

  @Patch(':id')
  @ApiBody({ type: UpdateUserRequestDto })
  update(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
    @Body() input: unknown,
  ) {
    const actorId = request.user?.sub;
    if (!actorId) throw new Error('Authenticated user is missing.');
    return this.users
      .update(id, updateUserSchema.parse(input), actorId)
      .then(envelope);
  }

  @Post(':id/invitation')
  resendInvitation(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const actorId = request.user?.sub;
    if (!actorId) throw new Error('Authenticated user is missing.');
    return this.users.resendInvitation(id, actorId).then(envelope);
  }

  @Patch(':id/enable')
  enable(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const actorId = request.user?.sub;
    if (!actorId) throw new Error('Authenticated user is missing.');
    return this.users.enable(id, actorId).then(envelope);
  }

  @Patch(':id/disable')
  disable(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const actorId = request.user?.sub;
    if (!actorId) throw new Error('Authenticated user is missing.');
    return this.users.disable(id, actorId).then(envelope);
  }
}
