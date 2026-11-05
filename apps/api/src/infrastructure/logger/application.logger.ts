import { Inject, Injectable } from '@nestjs/common';

import { PinoLogger } from 'nestjs-pino';

import { redactLoggerValue } from './logger.redaction.js';

export type LoggerFields = Record<string, unknown>;

@Injectable()
export class ApplicationLogger {
  constructor(@Inject(PinoLogger) private readonly logger: PinoLogger) {}

  info(fields: LoggerFields, message?: string): void {
    this.logger.info(redactLoggerValue(fields) as LoggerFields, message);
  }

  warn(fields: LoggerFields, message?: string): void {
    this.logger.warn(redactLoggerValue(fields) as LoggerFields, message);
  }

  error(fields: LoggerFields, message?: string): void {
    this.logger.error(redactLoggerValue(fields) as LoggerFields, message);
  }

  debug(fields: LoggerFields, message?: string): void {
    this.logger.debug(redactLoggerValue(fields) as LoggerFields, message);
  }
}
