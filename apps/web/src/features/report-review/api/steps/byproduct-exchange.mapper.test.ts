import { describe, expect, it } from 'vitest';

import { toReviewStep5 } from './byproduct-exchange.mapper';

describe('toReviewStep5', () => {
  it('maps partners with volume in tonnes and empty codes as null', () => {
    expect(
      toReviewStep5({
        hasExchanged: 'yes',
        exchangePartners: [
          {
            name: 'Cơ khí Hoà Khánh',
            industry: '',
            volume: 14.5,
            frequency: null,
            exchangeType: null,
          },
        ],
        demandRows: [{ material: 'Mùn cưa', purpose: '' }],
        barriers: ['other'],
        barrierOther: 'Kho',
        barrierNotes: '',
        sharePublic: false,
      }),
    ).toMatchObject({
      exchange: {
        hasExchanged: true,
        partners: [
          {
            businessName: 'Cơ khí Hoà Khánh',
            productionType: null,
            volumeTons: 14.5,
            frequency: null,
            exchangeType: null,
          },
        ],
      },
      materialNeeds: [{ materialType: 'Mùn cưa', purpose: null }],
      barriers: { codes: ['other'], other: 'Kho', proposal: null },
      network: { sharePublicData: false, features: [] },
    });
  });
});
