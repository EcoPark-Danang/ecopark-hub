import { ApiError } from '@/lib/api/errors';

export function parsePeriodId(periodId: string): number {
  const id = Number(periodId);
  if (!Number.isInteger(id) || id < 1) {
    throw new ApiError({
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Mã kỳ báo cáo không hợp lệ.',
    });
  }
  return id;
}
