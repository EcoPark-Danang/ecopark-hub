import type { ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  REPORT_CYCLE_TYPES_QUERY_KEY,
  REPORT_PERIODS_QUERY_KEY,
  useReportCycleTypes,
  useReportPeriodMutations,
} from './useReportPeriods';

const api = vi.hoisted(() => ({
  fetchReportCycleTypes: vi.fn(),
  generateReportPeriods: vi.fn(),
  createReportPeriod: vi.fn(),
}));

vi.mock('../api/report-periods.api', () => ({
  archiveReportPeriod: vi.fn(),
  createReportPeriod: api.createReportPeriod,
  deleteReportPeriod: vi.fn(),
  fetchReportCycleTypes: api.fetchReportCycleTypes,
  fetchReportPeriodStats: vi.fn(),
  fetchReportPeriods: vi.fn(),
  generateReportPeriods: api.generateReportPeriods,
  unarchiveReportPeriod: vi.fn(),
  updateReportPeriod: vi.fn(),
}));

function setup() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, invalidate, wrapper };
}

const GENERATE_INPUT = {
  year: 2027,
  cycleTypes: ['quarterly' as const],
  skipExisting: true,
};

beforeEach(() => {
  vi.clearAllMocks();
  api.fetchReportCycleTypes.mockResolvedValue([]);
  api.generateReportPeriods.mockResolvedValue({ created: [], planned: [] });
  api.createReportPeriod.mockResolvedValue({ id: 1 });
});

describe('report period query keys', () => {
  it('keeps cycle types outside the report-periods prefix', async () => {
    const { queryClient, wrapper } = setup();

    const { result } = renderHook(() => useReportCycleTypes(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(REPORT_CYCLE_TYPES_QUERY_KEY[0]).not.toBe(
      REPORT_PERIODS_QUERY_KEY[0],
    );
    expect(
      queryClient.getQueryCache().findAll({
        queryKey: REPORT_PERIODS_QUERY_KEY,
      }),
    ).toHaveLength(0);
  });

  it('does not refetch cycle types after a period mutation', async () => {
    const { wrapper } = setup();

    const { result } = renderHook(
      () => ({
        cycleTypes: useReportCycleTypes(),
        mutations: useReportPeriodMutations(),
      }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.cycleTypes.isSuccess).toBe(true));
    await act(() =>
      result.current.mutations.create.mutateAsync({
        name: 'Kỳ thử nghiệm',
        cycleType: 'supplementary',
        startDate: '2027-05-01',
        endDate: '2027-05-31',
      }),
    );

    expect(api.fetchReportCycleTypes).toHaveBeenCalledOnce();
  });
});

describe('generate invalidation', () => {
  it('does not invalidate the list or stats after a dry run', async () => {
    const { invalidate, wrapper } = setup();
    const { result } = renderHook(() => useReportPeriodMutations(), {
      wrapper,
    });

    await act(() =>
      result.current.generate.mutateAsync({ ...GENERATE_INPUT, dryRun: true }),
    );

    expect(invalidate).not.toHaveBeenCalled();
  });

  it('invalidates the report-periods prefix after a real generate', async () => {
    const { invalidate, wrapper } = setup();
    const { result } = renderHook(() => useReportPeriodMutations(), {
      wrapper,
    });

    await act(() =>
      result.current.generate.mutateAsync({
        ...GENERATE_INPUT,
        dryRun: false,
      }),
    );

    expect(invalidate).toHaveBeenCalledWith({
      queryKey: REPORT_PERIODS_QUERY_KEY,
    });
  });
});
