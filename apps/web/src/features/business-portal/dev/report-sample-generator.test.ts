import { afterEach, describe, expect, it, vi } from 'vitest';

import { byproductExchangeReportSchema } from '../schemas/report-step-byproduct-exchange';
import { emissionsReportSchema } from '../schemas/report-step-emissions';
import { step1GeneralProductionSchema } from '../schemas/step1-general-production';
import { step2EnvEcoIndustrialSchema } from '../schemas/step2-env-eco-industrial';
import { step3WastewaterReuseSchema } from '../schemas/step3-wastewater-reuse';
import { step4SolidWasteSchema } from '../schemas/step4-solid-waste';
import { isReportDevAutofillEnabled } from './report-dev-autofill-config';
import {
  generateStep1Sample,
  generateStep2Sample,
  generateStep3Sample,
  generateStep4Sample,
  generateStep5Sample,
  generateStep6Sample,
} from './report-sample-generator';

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1_664_525 * state + 1_013_904_223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

describe('isReportDevAutofillEnabled', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('defaults to enabled in development and disabled in test/production', () => {
    vi.stubEnv('NEXT_PUBLIC_ENABLE_REPORT_DEV_AUTOFILL', '');

    vi.stubEnv('NODE_ENV', 'development');
    expect(isReportDevAutofillEnabled()).toBe(true);

    vi.stubEnv('NODE_ENV', 'test');
    expect(isReportDevAutofillEnabled()).toBe(false);

    vi.stubEnv('NODE_ENV', 'production');
    expect(isReportDevAutofillEnabled()).toBe(false);
  });

  it('honors explicit NEXT_PUBLIC_ENABLE_REPORT_DEV_AUTOFILL overrides', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_ENABLE_REPORT_DEV_AUTOFILL', 'true');
    expect(isReportDevAutofillEnabled()).toBe(true);

    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('NEXT_PUBLIC_ENABLE_REPORT_DEV_AUTOFILL', 'false');
    expect(isReportDevAutofillEnabled()).toBe(false);
  });
});

describe('report sample generator', () => {
  it('generates schema-valid samples across all 6 steps over many random seeds', () => {
    for (let seed = 1; seed <= 30; seed += 1) {
      const rng = createSeededRng(seed * 7919);

      const step1 = generateStep1Sample(undefined, rng);
      expect(step1GeneralProductionSchema.safeParse(step1).success).toBe(true);
      expect(step1.totalEmployees).toBe(
        step1.officialEmployees +
          (step1.seasonalEmployees ?? 0) +
          (step1.otherEmployees ?? 0),
      );
      expect(step1.otherFuelName).toBeTruthy();
      expect(step1.otherFuelUnit).toBeTruthy();

      const step2 = generateStep2Sample(rng);
      expect(step2EnvEcoIndustrialSchema.safeParse(step2).success).toBe(true);

      const step3 = generateStep3Sample(rng);
      expect(step3WastewaterReuseSchema.safeParse(step3).success).toBe(true);
      const totalShare = step3.processRows.reduce(
        (sum, row) => sum + row.percentage,
        0,
      );
      expect(totalShare).toBe(100);
      expect(step3.pollutants).toHaveLength(7);

      const step4 = generateStep4Sample(rng);
      expect(step4SolidWasteSchema.safeParse(step4).success).toBe(true);

      const step5 = generateStep5Sample(rng);
      expect(byproductExchangeReportSchema.safeParse(step5).success).toBe(true);

      const step6 = generateStep6Sample(rng);
      expect(emissionsReportSchema.safeParse(step6).success).toBe(true);
      expect(step6.solutions.includes('none')).toBe(false);
    }
  });

  it('preserves existing valid business fields on step 1 when present', () => {
    const sample = generateStep1Sample(
      {
        businessName: 'Công ty TNHH Thử Nghiệm Riêng',
        taxCode: '0401234567',
        industrialPark: 'lien-chieu',
        address: 'Lô A1, KCN Liên Chiểu',
      },
      createSeededRng(42),
    );

    expect(sample.businessName).toBe('Công ty TNHH Thử Nghiệm Riêng');
    expect(sample.taxCode).toBe('0401234567');
    expect(sample.industrialPark).toBe('lien-chieu');
    expect(sample.address).toBe('Lô A1, KCN Liên Chiểu');
  });

  it('produces varied figures across different runs', () => {
    const first = generateStep1Sample(undefined, createSeededRng(101));
    const second = generateStep1Sample(undefined, createSeededRng(202));

    expect(first.gridElectricityMonthly).not.toBe(
      second.gridElectricityMonthly,
    );
    expect(first.cleanWaterMonthly).not.toBe(second.cleanWaterMonthly);
  });
});
