import type { ErrorCode } from './error-code.js';

export type ErrorDetails = Record<string, unknown>;

export type ErrorResponse = {
  error: {
    code: ErrorCode;
    message: string;
    details?: ErrorDetails;
  };
};
