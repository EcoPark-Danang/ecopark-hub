import { describe, expect, it } from 'vitest';

import { byproductExchangeReportSchema } from './report-step-byproduct-exchange';

describe('byproductExchangeReportSchema', () => {
  it('accepts a business without secondary-material needs', () => {
    expect(
      byproductExchangeReportSchema.safeParse({
        hasExchanged: 'no',
        exchangePartners: [],
        demandRows: [],
        barriers: [],
        barrierNotes: '',
        sharePublic: false,
        platformFeatures: [],
      }).success,
    ).toBe(true);
  });
});

describe('exchange partner options', () => {
  const baseValues = {
    hasExchanged: 'yes',
    demandRows: [{ material: 'Phôi sắt', purpose: '' }],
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

  it.each(['commercial', 'free', 'other'])(
    'accepts the %s exchange type',
    (exchangeType) => {
      expect(
        byproductExchangeReportSchema.safeParse({
          ...baseValues,
          exchangePartners: [{ ...partner, exchangeType }],
        }).success,
      ).toBe(true);
    },
  );

  it.each(['freight_support', 'offset'])(
    'rejects the removed %s exchange type',
    (exchangeType) => {
      expect(
        byproductExchangeReportSchema.safeParse({
          ...baseValues,
          exchangePartners: [{ ...partner, exchangeType }],
        }).success,
      ).toBe(false);
    },
  );

  it('rejects Vietnamese labels instead of codes', () => {
    expect(
      byproductExchangeReportSchema.safeParse({
        ...baseValues,
        exchangePartners: [{ ...partner, frequency: 'Định kỳ hàng tháng' }],
      }).success,
    ).toBe(false);
  });
});
