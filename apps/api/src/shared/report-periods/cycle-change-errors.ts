import { ERROR_CATALOG } from '@ecopark-hub/api-contract';

import { AppError } from '@shared/errors/app-error.js';
import { ErrorCode } from '@shared/errors/error-code.js';

import type { CycleRejection } from './cycle-change.js';

/** Service-boundary mapping of a refused business cycle (contract 2.3, 2.7). */
export function cycleRejectionError(rejection: CycleRejection): AppError {
  if (rejection.status === 'cycle_locked') {
    return new AppError({
      code: ErrorCode.CYCLE_LOCKED_FOR_YEAR,
      message: ERROR_CATALOG.CYCLE_LOCKED_FOR_YEAR.message,
      status: 409,
      details: {
        year: rejection.year,
        changeAllowedFrom: `${rejection.year + 1}-01-01`,
      },
    });
  }
  return new AppError({
    code: ErrorCode.VALIDATION_ERROR,
    message: ERROR_CATALOG.VALIDATION_ERROR.message,
    status: 400,
    details: {
      issues: [
        {
          path: 'reportCycleTypeId',
          message: 'A business cannot use the supplementary cycle',
        },
      ],
    },
  });
}

/** True when an outcome is a refused cycle rather than a feature outcome. */
export function isCycleRejection(outcome: {
  status: string;
}): outcome is CycleRejection {
  return (
    outcome.status === 'supplementary_cycle' ||
    outcome.status === 'cycle_locked'
  );
}
