import {
  HttpStatus,
  Module,
  RequestMethod,
  StandardSchemaValidationPipe,
} from '@nestjs/common';
import type { MiddlewareConsumer, NestModule } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';

import { ERROR_CATALOG } from '@ecopark-hub/api-contract';

import { RequestContextMiddleware } from '@infrastructure/logger/logger.middleware.js';

import { AppError } from './errors/app-error.js';
import { ErrorCode } from './errors/error-code.js';
import { AllExceptionsFilter } from './filters/all-exceptions.filter.js';
import { ResponseEnvelopeInterceptor } from './interceptors/response-envelope.interceptor.js';

@Module({
  providers: [
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseEnvelopeInterceptor,
    },
    {
      provide: APP_PIPE,
      useValue: new StandardSchemaValidationPipe({
        exceptionFactory: (issues) =>
          new AppError({
            code: ErrorCode.VALIDATION_ERROR,
            message: ERROR_CATALOG.VALIDATION_ERROR.message,
            status: HttpStatus.BAD_REQUEST,
            details: {
              issues: issues.map((issue) => ({
                path: (issue.path ?? [])
                  .map((segment) =>
                    typeof segment === 'object' ? segment.key : segment,
                  )
                  .join('.'),
                message: issue.message,
              })),
            },
          }),
      }),
    },
  ],
})
export class SharedModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer
      .apply(RequestContextMiddleware)
      .forRoutes({ path: '{*path}', method: RequestMethod.ALL });
  }
}
