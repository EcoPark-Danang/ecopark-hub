import { describe, expect, it } from 'vitest';

import {
  byproductExchangeReportSchema,
  fromStep5Section,
  toStep5Payload,
} from './report-step-byproduct-exchange';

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

describe('step 5 section mapping', () => {
  const partner = {
    name: 'Công ty A',
    industry: '',
    frequency: 'monthly',
    exchangeType: 'commercial',
  } as const;
  const values = {
    hasExchanged: 'yes',
    exchangePartners: [partner, { ...partner, volume: 14.5 }],
    demandRows: [],
    barriers: [],
    barrierOther: '',
    barrierNotes: '',
    sharePublic: false,
    platformFeatures: [],
    platformFeatureOther: '',
  } as const;

  it('sends partner volumes as tonnes or null', () => {
    const payload = toStep5Payload({
      ...values,
      exchangePartners: [...values.exchangePartners],
      demandRows: [],
      barriers: [],
      platformFeatures: [],
    });

    expect(payload.exchangePartners).toEqual([
      { ...partner, volume: null },
      { ...partner, volume: 14.5 },
    ]);
  });

  it('restores a null partner volume as empty', () => {
    const restored = fromStep5Section(
      {
        ...values,
        exchangePartners: [],
        demandRows: [],
        barriers: [],
        platformFeatures: [],
      },
      { exchangePartners: [{ ...partner, volume: null }] },
    );

    expect(restored.exchangePartners).toEqual([
      { ...partner, volume: undefined },
    ]);
  });
});
