import { describe, expect, it, vi } from 'vitest';

import {
  Step1GeneralProduction,
  Step2EnvEcoIndustrial,
  Step3WastewaterReuse,
  Step4SolidWaste,
  Step5ByproductExchange,
  Step6Emissions,
} from '@/features/nop-bao-cao-6-buoc';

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

describe('ReportingStepPage (6-step clone)', () => {
  it('maps step 1 to the merged general + production form', async () => {
    const content = (await resolveStep('1')) as { type: unknown };

    expect(content.type).toBe(Step1GeneralProduction);
  });

  it('maps step 2 to the merged environment + eco-industrial form', async () => {
    const content = (await resolveStep('2')) as { type: unknown };

    expect(content.type).toBe(Step2EnvEcoIndustrial);
  });

  it('maps step 3 to the merged wastewater + water-reuse form', async () => {
    const content = (await resolveStep('3')) as { type: unknown };

    expect(content.type).toBe(Step3WastewaterReuse);
  });

  it('maps step 4 to the solid waste form', async () => {
    const content = (await resolveStep('4')) as { type: unknown };

    expect(content.type).toBe(Step4SolidWaste);
  });

  it('maps step 5 to the byproduct exchange form', async () => {
    const content = (await resolveStep('5')) as { type: unknown };

    expect(content.type).toBe(Step5ByproductExchange);
  });

  it('maps step 6 to the emissions form', async () => {
    const content = (await resolveStep('6')) as { type: unknown };

    expect(content.type).toBe(Step6Emissions);
  });

  it('calls notFound for unknown route segments', async () => {
    await expect(resolveStep('khong-ton-tai')).rejects.toThrow(
      'NEXT_NOT_FOUND',
    );
    expect(notFound).toHaveBeenCalled();
  });
});
