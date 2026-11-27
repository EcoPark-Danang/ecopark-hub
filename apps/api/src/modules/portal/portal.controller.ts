import {
  Body,
  Controller,
  Get,
  Inject,
  Put,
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

import { PortalService } from './portal.service.js';
import { ConfirmBusinessOnboardingRequestDto } from './portal.swagger.js';

const onboardingSchema = z.object({
  name: z.string().trim().min(2),
  email: z.email(),
  phone: z.string().regex(/^0\d{9,10}$/),
  address: z.string().trim().min(1),
  operatingStatus: z.enum(['active', 'temporarily_closed', 'closed']),
  isFdi: z.boolean(),
  reportCycleTypeId: z.number().int().positive().nullable(),
});

type AuthenticatedRequest = Request & { user?: { sub?: number } };

@Controller('portal/business')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('business')
@ApiTags('portal')
@ApiBearerAuth('accessToken')
@ApiCommonErrorResponses()
@ApiErrorResponse({
  status: 401,
  code: ErrorCode.UNAUTHORIZED,
  description: ERROR_CATALOG.UNAUTHORIZED.message,
})
export class PortalController {
  constructor(@Inject(PortalService) private readonly portal: PortalService) {}

  @Get()
  async getBusiness(@Req() request: AuthenticatedRequest) {
    return envelope(await this.portal.getBusiness(Number(request.user?.sub)));
  }

  @Put('onboarding')
  @ApiBody({ type: ConfirmBusinessOnboardingRequestDto })
  @ApiErrorResponse({
    status: 409,
    code: ErrorCode.CYCLE_LOCKED_FOR_YEAR,
    description: ERROR_CATALOG.CYCLE_LOCKED_FOR_YEAR.message,
  })
  async confirmOnboarding(
    @Req() request: AuthenticatedRequest,
    @Body() input: unknown,
  ) {
    return envelope(
      await this.portal.confirmOnboarding(
        Number(request.user?.sub),
        onboardingSchema.parse(input),
      ),
    );
  }
}
