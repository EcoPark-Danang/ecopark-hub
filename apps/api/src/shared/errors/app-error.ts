import type { ErrorCode, ErrorDetails } from '@ecopark-hub/api-contract';

export type AppErrorOptions = {
  code: ErrorCode;
  message: string;
  status: number;
  details?: ErrorDetails;
};

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly details?: ErrorDetails;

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
