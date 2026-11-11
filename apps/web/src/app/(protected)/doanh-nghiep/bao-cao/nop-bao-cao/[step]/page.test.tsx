import { describe, expect, it, vi } from 'vitest';

import {
  ReportByproductExchangeStep,
  ReportEcoIndustrialStep,
  ReportEmissionsStep,
  ReportEnvironmentalStep,
  ReportGeneralStep,
  ReportProductionEnergyStep,
  ReportSolidWasteStep,
  ReportWastewaterStep,
  ReportWaterReuseStep,
} from '@/features/business-portal';

import ReportingStepPage from './page';

const { notFound } = vi.hoisted(() => ({
  notFound: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
}));

vi.mock('next/navigation', () => ({
  notFound,
}));

async function resolveStep(step: string) {
  const result = ReportingStepPage({ params: Promise.resolve({ step }) });
  const suspense = result as unknown as {
    props: { children: Promise<unknown> };
  };

  return suspense.props.children;
}

describe('ReportingStepPage', () => {
  it('maps the first three numeric route segments to their step forms', async () => {
    expect(((await resolveStep('1')) as { type: unknown }).type).toBe(
      ReportGeneralStep,
    );
    expect(((await resolveStep('2')) as { type: unknown }).type).toBe(
      ReportProductionEnergyStep,
    );
    expect(((await resolveStep('3')) as { type: unknown }).type).toBe(
      ReportEnvironmentalStep,
    );
  });

  it('maps steps 4 through 6 to their step forms', async () => {
    expect(((await resolveStep('4')) as { type: unknown }).type).toBe(
      ReportEcoIndustrialStep,
    );
    expect(((await resolveStep('5')) as { type: unknown }).type).toBe(
      ReportWastewaterStep,
    );
    expect(((await resolveStep('6')) as { type: unknown }).type).toBe(
      ReportWaterReuseStep,
    );
  });

  it('maps steps 7 through 9 to their step forms', async () => {
    expect(((await resolveStep('7')) as { type: unknown }).type).toBe(
      ReportSolidWasteStep,
    );
    expect(((await resolveStep('8')) as { type: unknown }).type).toBe(
      ReportByproductExchangeStep,
    );
    expect(((await resolveStep('9')) as { type: unknown }).type).toBe(
      ReportEmissionsStep,
    );
  });

  it('calls notFound for unknown route segments', async () => {
    await expect(resolveStep('khong-ton-tai')).rejects.toThrow(
      'NEXT_NOT_FOUND',
    );
    expect(notFound).toHaveBeenCalled();
  });
});
