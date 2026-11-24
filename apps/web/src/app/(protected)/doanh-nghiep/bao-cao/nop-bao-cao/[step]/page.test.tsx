import { describe, expect, it, vi } from 'vitest';

import { ReportStepContent } from '@/features/business-portal';

import ReportingStepPage from './page';

const { notFound } = vi.hoisted(() => ({
  notFound: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
}));

vi.mock('next/navigation', () => ({
  notFound,
}));

vi.mock('@/features/business-portal', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  ReportStepContent: vi.fn(() => null),
}));

type StepContentElement = {
  type: unknown;
  props: { stepKey: string; reportIdParam: unknown };
};

async function resolveStep(step: string, reportId?: string) {
  const result = ReportingStepPage({
    params: Promise.resolve({ step }),
    searchParams: Promise.resolve(reportId === undefined ? {} : { reportId }),
  });
  const suspense = result as unknown as {
    props: { children: Promise<StepContentElement> };
  };

  return suspense.props.children;
}

describe('ReportingStepPage', () => {
  it.each([
    ['1', 'general-production'],
    ['2', 'environment-eco-industrial'],
    ['3', 'wastewater-reuse'],
    ['4', 'solid-waste'],
    ['5', 'byproduct-exchange'],
    ['6', 'emissions'],
  ])(
    'maps segment %s to the %s step with its report id',
    async (segment, key) => {
      const content = await resolveStep(segment, '77');

      expect(content.type).toBe(ReportStepContent);
      expect(content.props).toEqual({ stepKey: key, reportIdParam: '77' });
    },
  );

  it('calls notFound for unknown route segments', async () => {
    await expect(resolveStep('khong-ton-tai')).rejects.toThrow(
      'NEXT_NOT_FOUND',
    );
    expect(notFound).toHaveBeenCalled();
  });
});
