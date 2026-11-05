import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiTags } from '@nestjs/swagger';

import type { Request } from 'express';
import { z } from 'zod';

import { ERROR_CATALOG } from '@ecopark-hub/api-contract';

import { JwtAuthGuard } from '@shared/auth/jwt-auth.guard.js';
import { Roles } from '@shared/auth/roles.decorator.js';
import { RolesGuard } from '@shared/auth/roles.guard.js';
import { envelope } from '@shared/dto/api-response.js';
import { ErrorCode } from '@shared/errors/error-code.js';
import {
  ApiCommonErrorResponses,
  ApiErrorResponse,
} from '@shared/swagger/api-error-response.decorator.js';

import { ProfileService } from './profile.service.js';
import {
  ChangePasswordRequestDto,
  UpdateProfileRequestDto,
} from './profile.swagger.js';

const updateSchema = z.object({
  fullName: z.string().trim().min(2),
  phone: z
    .string()
    .regex(/^0\d{9,10}$/)
    .nullable(),
});
const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8),
    confirmPassword: z.string().min(1),
  })
  .refine((input) => input.newPassword === input.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Mật khẩu xác nhận không khớp.',
  });

type AuthenticatedRequest = Request & { user?: { sub?: number } };

@Controller('profile')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiTags('profile')
@ApiBearerAuth('accessToken')
@ApiCommonErrorResponses()
@ApiErrorResponse({
  status: 401,
  code: ErrorCode.UNAUTHORIZED,
  description: ERROR_CATALOG.UNAUTHORIZED.message,
})
export class ProfileController {
  constructor(
    @Inject(ProfileService) private readonly profile: ProfileService,
  ) {}

  @Get()
  async getProfile(@Req() request: AuthenticatedRequest) {
    return envelope(await this.profile.getProfile(Number(request.user?.sub)));
  }

  @Patch()
  @Roles('admin', 'officer', 'data_entry', 'business')
  @ApiBody({ type: UpdateProfileRequestDto })
  async updateProfile(
    @Req() request: AuthenticatedRequest,
    @Body() input: unknown,
  ) {
    return envelope(
      await this.profile.updateProfile(
        Number(request.user?.sub),
        updateSchema.parse(input),
      ),
    );
  }

  @Post('change-password')
  @HttpCode(204)
  @Roles('admin', 'officer', 'data_entry', 'business')
  @ApiBody({ type: ChangePasswordRequestDto })
  async changePassword(
    @Req() request: AuthenticatedRequest,
    @Body() input: unknown,
  ) {
    const payload = changePasswordSchema.parse(input);
    await this.profile.changePassword(
      Number(request.user?.sub),
      payload.currentPassword,
      payload.newPassword,
    );
  }
}
