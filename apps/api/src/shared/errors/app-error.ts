import type { ErrorCode } from './error-code.js';

export type AppErrorOptions = {
  code: ErrorCode;
  message: string;
  status: number;
  details?: Record<string, unknown>;
};

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly details?: Record<string, unknown>;

  constructor({ code, message, status, details }: AppErrorOptions) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;

    if (details) {
      this.details = details;
    }
  }
}
