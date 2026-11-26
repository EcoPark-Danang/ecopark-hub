'use client';

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import type {
  CreateReportPeriodRequest,
  GenerateReportPeriodsRequest,
  UpdateReportPeriodRequest,
} from '@ecopark-hub/api-contract';

import {
  type FetchReportPeriodStatsParams,
  type FetchReportPeriodsParams,
  archiveReportPeriod,
  createReportPeriod,
  deleteReportPeriod,
  fetchReportCycleTypes,
  fetchReportPeriodStats,
  fetchReportPeriods,
  generateReportPeriods,
  unarchiveReportPeriod,
  updateReportPeriod,
} from '../api/report-periods.api';

export const REPORT_PERIODS_QUERY_KEY = ['report-periods'] as const;

export function useReportPeriods(params: FetchReportPeriodsParams = {}) {
  return useQuery({
    queryKey: [...REPORT_PERIODS_QUERY_KEY, params],
    queryFn: () => fetchReportPeriods(params),
    placeholderData: keepPreviousData,
  });
}

const CYCLE_TYPES_STALE_TIME_MS = 60 * 60 * 1000;

export function useReportCycleTypes() {
  return useQuery({
    queryKey: [...REPORT_PERIODS_QUERY_KEY, 'cycle-types'],
    queryFn: fetchReportCycleTypes,
    staleTime: CYCLE_TYPES_STALE_TIME_MS,
  });
}

export function useReportPeriodStats(
  params: FetchReportPeriodStatsParams = {},
) {
  return useQuery({
    queryKey: [...REPORT_PERIODS_QUERY_KEY, 'stats', params],
    queryFn: () => fetchReportPeriodStats(params),
    placeholderData: keepPreviousData,
  });
}

/**
 * Mutations for report periods. Each one invalidates the `['report-periods']`
 * prefix, which covers both the list and the stats queries.
 */
export function useReportPeriodMutations() {
  const queryClient = useQueryClient();
  const onSuccess = () =>
    queryClient.invalidateQueries({ queryKey: REPORT_PERIODS_QUERY_KEY });

  return {
    create: useMutation({
      mutationFn: (input: CreateReportPeriodRequest) =>
        createReportPeriod(input),
      onSuccess,
    }),
    update: useMutation({
      mutationFn: ({
        id,
        input,
      }: {
        id: number;
        input: UpdateReportPeriodRequest;
      }) => updateReportPeriod(id, input),
      onSuccess,
    }),
    generate: useMutation({
      mutationFn: (input: GenerateReportPeriodsRequest) =>
        generateReportPeriods(input),
      onSuccess,
    }),
    archive: useMutation({
      mutationFn: ({ id, reason }: { id: number; reason?: string }) =>
        archiveReportPeriod(id, reason),
      onSuccess,
    }),
    unarchive: useMutation({
      mutationFn: (id: number) => unarchiveReportPeriod(id),
      onSuccess,
    }),
    remove: useMutation({
      mutationFn: (id: number) => deleteReportPeriod(id),
      onSuccess,
    }),
  };
}
