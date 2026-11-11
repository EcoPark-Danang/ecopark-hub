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
