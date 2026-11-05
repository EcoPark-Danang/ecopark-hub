import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiExtraModels,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import type { Request } from 'express';
import { z } from 'zod';

import { ERROR_CATALOG } from '@ecopark-hub/api-contract';

import { JwtAuthGuard } from '@shared/auth/jwt-auth.guard.js';
import { envelope } from '@shared/dto/api-response.js';
import { ErrorCode } from '@shared/errors/error-code.js';
import {
  ApiCommonErrorResponses,
  ApiErrorResponse,
} from '@shared/swagger/api-error-response.decorator.js';

import { AuthService } from './auth.service.js';
import {
  AUTH_SWAGGER_MODELS,
  LOGIN_REQUEST_BODY,
  LogoutRequestDto,
  PASSWORD_RESET_REQUEST_BODY,
  RefreshTokenRequestDto,
  TokenPasswordRequestDto,
} from './auth.swagger.js';

const loginSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('business'),
    taxCode: z.string().regex(/^\d{10}(-\d{3})?$/),
    password: z.string().min(1),
  }),
  z.object({
    type: z.literal('staff'),
    email: z.email(),
    password: z.string().min(1),
  }),
]);

const activationSchema = z.object({
  token: z.string().min(40),
  password: z.string().min(8),
});
const resetRequestSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('business'), taxCode: z.string() }),
  z.object({ type: z.literal('staff'), email: z.email() }),
]);
const refreshSchema = z.object({ refreshToken: z.string().min(40) });

@ApiTags('auth')
@ApiExtraModels(...AUTH_SWAGGER_MODELS)
@Controller('auth')
@ApiCommonErrorResponses()
export class AuthController {
  constructor(@Inject(AuthService) private readonly auth: AuthService) {}

  @Post('login')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiBody(LOGIN_REQUEST_BODY)
  @ApiErrorResponse({
    status: 401,
    code: ErrorCode.INVALID_CREDENTIALS,
    description: ERROR_CATALOG.INVALID_CREDENTIALS.message,
  })
  @ApiErrorResponse({
    status: 429,
    code: ErrorCode.RATE_LIMITED,
    description: ERROR_CATALOG.RATE_LIMITED.message,
  })
  async login(@Body() input: unknown) {
    return envelope(await this.auth.login(loginSchema.parse(input)));
  }

  @Post('refresh')
  @ApiBody({ type: RefreshTokenRequestDto })
  @ApiErrorResponse({
    status: 401,
    code: ErrorCode.UNAUTHORIZED,
    description: ERROR_CATALOG.UNAUTHORIZED.message,
  })
  async refresh(@Body() input: unknown) {
    const payload = refreshSchema.parse(input);
    return envelope(await this.auth.refresh(payload.refreshToken));
  }

  @Post('logout')
  @HttpCode(204)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('accessToken')
  @ApiBody({ type: LogoutRequestDto })
  @ApiErrorResponse({
    status: 401,
    code: ErrorCode.UNAUTHORIZED,
    description: ERROR_CATALOG.UNAUTHORIZED.message,
  })
  async logout(@Body() input: unknown) {
    const payload = z
      .object({ refreshToken: z.string().min(40).optional() })
      .parse(input ?? {});
    await this.auth.logout(payload.refreshToken);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('accessToken')
  @ApiErrorResponse({
    status: 401,
    code: ErrorCode.UNAUTHORIZED,
    description: ERROR_CATALOG.UNAUTHORIZED.message,
  })
  async me(@Req() request: Request & { user?: { sub?: number } }) {
    return envelope(await this.auth.me(Number(request.user?.sub)));
  }

  @Get('activation/:token')
  async previewActivation(@Param('token') token: string) {
    return envelope(await this.auth.previewActivation(token));
  }

  @Post('activation')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiBody({ type: TokenPasswordRequestDto })
  @ApiErrorResponse({
    status: 400,
    code: ErrorCode.TOKEN_INVALID,
    description: ERROR_CATALOG.TOKEN_INVALID.message,
  })
  @ApiErrorResponse({
    status: 429,
    code: ErrorCode.RATE_LIMITED,
    description: ERROR_CATALOG.RATE_LIMITED.message,
  })
  async activate(@Body() input: unknown) {
    const payload = activationSchema.parse(input);
    return envelope(await this.auth.activate(payload.token, payload.password));
  }

  @Get('password-reset/:token')
  async previewPasswordReset(@Param('token') token: string) {
    return envelope(await this.auth.previewPasswordReset(token));
  }

  @Post('password-reset/request')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(202)
  @ApiBody(PASSWORD_RESET_REQUEST_BODY)
  @ApiErrorResponse({
    status: 429,
    code: ErrorCode.RATE_LIMITED,
    description: ERROR_CATALOG.RATE_LIMITED.message,
  })
  async requestPasswordReset(@Body() input: unknown) {
    await this.auth.requestPasswordReset(resetRequestSchema.parse(input));
    return envelope({ status: 'accepted' });
  }

  @Post('password-reset')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(204)
  @ApiBody({ type: TokenPasswordRequestDto })
  @ApiErrorResponse({
    status: 400,
    code: ErrorCode.TOKEN_INVALID,
    description: ERROR_CATALOG.TOKEN_INVALID.message,
  })
  @ApiErrorResponse({
    status: 429,
    code: ErrorCode.RATE_LIMITED,
    description: ERROR_CATALOG.RATE_LIMITED.message,
  })
  async resetPassword(@Body() input: unknown) {
    const payload = activationSchema.parse(input);
    await this.auth.resetPassword(payload.token, payload.password);
  }
}
