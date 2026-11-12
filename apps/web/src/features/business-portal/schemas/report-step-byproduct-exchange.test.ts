import { describe, expect, it } from 'vitest';

import { byproductExchangeReportSchema } from './report-step-byproduct-exchange';

describe('byproductExchangeReportSchema', () => {
  it('requires at least one secondary-material demand row', () => {
    expect(() =>
      byproductExchangeReportSchema.parse({
        hasExchanged: 'no',
        exchangePartners: [],
        demandRows: [],
        barriers: [],
        barrierNotes: '',
        sharePublic: false,
        platformFeatures: [],
      }),
    ).toThrow();
  });
});

describe('exchange partner options', () => {
  const baseValues = {
    hasExchanged: 'yes',
    demandRows: [{ material: 'Phôi sắt', purpose: '', requirement: '' }],
    barriers: [],
    barrierNotes: '',
    sharePublic: false,
    platformFeatures: [],
  };
  const partner = {
    name: 'Công ty A',
    industry: '',
    volume: '',
    frequency: 'monthly',
    exchangeType: 'commercial',
  };

  it('accepts frequency and exchange type codes', () => {
    expect(
      byproductExchangeReportSchema.safeParse({
        ...baseValues,
        exchangePartners: [partner],
      }).success,
    ).toBe(true);
  });

  it('rejects Vietnamese labels instead of codes', () => {
    expect(
      byproductExchangeReportSchema.safeParse({
        ...baseValues,
        exchangePartners: [{ ...partner, frequency: 'Định kỳ hàng tháng' }],
      }).success,
    ).toBe(false);
  });
});
