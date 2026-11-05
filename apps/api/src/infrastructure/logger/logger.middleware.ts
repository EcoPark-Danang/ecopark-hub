import { Inject, Injectable } from '@nestjs/common';
import type { NestMiddleware } from '@nestjs/common';

import type { NextFunction, Request, Response } from 'express';

import { LoggerContextStore, getRequestId } from './logger.context.js';

@Injectable()
export class RequestContextMiddleware implements NestMiddleware {
  constructor(
    @Inject(LoggerContextStore) private readonly store: LoggerContextStore,
  ) {}

  use(request: Request, response: Response, next: NextFunction): void {
    const requestId = getRequestId(
      request.headers['x-request-id'] ?? request.id,
    );
    response.setHeader('x-request-id', requestId);

    this.store.run(
      {
        requestId,
        method: request.method,
        route: request.path,
      },
      () => next(),
    );
  }
}
