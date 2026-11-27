'use client';

import { useMemo } from 'react';

import type { RecurringReportCycleType } from '@ecopark-hub/api-contract';

import { useReportCycleTypes } from '@/features/reporting-periods/hooks/useReportPeriods';

import {
  DEFAULT_REPORT_CYCLE_CODE,
  REPORT_CYCLE_DESCRIPTIONS,
} from '../constants';

export type BusinessCycleOption = {
  id: number;
  code: RecurringReportCycleType;
  name: string;
  description: string;
};

/**
 * Cycle options for business forms, loaded from the API by code so seeded ids
 * never leak into the UI. Supplementary is never assignable to a business.
 */
export function useBusinessCycleOptions(): {
  options: BusinessCycleOption[];
  defaultOptionId: number | undefined;
  isLoading: boolean;
  isError: boolean;
} {
  const { data, isLoading, isError } = useReportCycleTypes();

  return useMemo(() => {
    const options: BusinessCycleOption[] = [];
    for (const cycle of data ?? []) {
      if (cycle.code === 'supplementary') continue;
      options.push({
        id: cycle.id,
        code: cycle.code,
        name:
          cycle.code === DEFAULT_REPORT_CYCLE_CODE
            ? `${cycle.name} (Mặc định)`
            : cycle.name,
        description: REPORT_CYCLE_DESCRIPTIONS[cycle.code],
      });
    }
    return {
      options,
      defaultOptionId: options.find(
        (option) => option.code === DEFAULT_REPORT_CYCLE_CODE,
      )?.id,
      isLoading,
      isError,
    };
  }, [data, isLoading, isError]);
}
