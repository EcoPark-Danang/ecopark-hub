import type { ReportPeriod } from '../types';

type PeriodOverrides = Omit<Partial<ReportPeriod>, 'permissions'> & {
  permissions?: Partial<ReportPeriod['permissions']>;
};

export function buildReportPeriod(
  overrides: PeriodOverrides = {},
): ReportPeriod {
  const { permissions, ...rest } = overrides;
  return {
    id: 12,
    name: 'Năm 2026 - Quý 1',
    cycleType: 'quarterly',
    startDate: '2026-01-01',
    endDate: '2026-03-31',
    submissionDeadline: '2026-03-31T16:59:59.999Z',
    status: 'closed',
    archivedAt: null,
    archivedBy: null,
    reportCount: 0,
    permissions: {
      canEditSchedule: true,
      canDelete: true,
      canArchive: true,
      canUnarchive: false,
      ...permissions,
    },
    createdAt: '2025-12-20T03:00:00.000Z',
    updatedAt: '2025-12-20T03:00:00.000Z',
    ...rest,
  };
}
