import { ApiError } from '@/lib/api/errors';

/**
 * Parses the `[periodId]` route segment. A malformed id names no period, so
 * it answers 404 NOT_FOUND like the API does (contract 3.9).
 */
export function parsePeriodId(periodId: string): number {
  const id = Number(periodId);
  if (!Number.isInteger(id) || id < 1) {
    throw new ApiError({
      status: 404,
      code: 'NOT_FOUND',
      message: 'Không tìm thấy kỳ báo cáo.',
    });
  }
  return id;
}
