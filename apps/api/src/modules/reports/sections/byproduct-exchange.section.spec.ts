import { describe, expect, it } from 'vitest';

import { Prisma } from '@generated/prisma/client.js';

import {
  type ByproductExchangeRecord,
  toByproductExchangeSection,
} from './byproduct-exchange.section.js';

const decimal = (value: string) => new Prisma.Decimal(value);

const partner = (
  name: string,
  exchangeType: string | null,
  overrides: object = {},
) => ({
  partnerBusinessName: name,
  partnerProductionType: 'Sản xuất bao bì',
  quantity: decimal('12.5'),
  frequency: 'monthly',
  exchangeType: exchangeType === null ? null : { value: exchangeType },
  ...overrides,
});

const record: ByproductExchangeRecord = {
  solidWaste: {
    // Step 4 columns of the shared row are not read by step 5.
    ordinaryWasteTons: decimal('12.5'),
    hazardousWasteTons: null,
    otherWasteTons: null,
    storageArea: null,
    hasExchangedByproducts: true,
    exchangeBarrierCodes: ['logistics', 'other:Chưa có kho trung chuyển'],
    barrierProposal: 'Cần điểm tập kết chung',
    sharePublicData: true,
    networkFeatureCodes: ['matching', 'ghg'],
  },
  byproductExchanges: [
    partner('Công ty Giấy Hòa Khánh', 'Mua bán'),
    partner('Công ty Nhựa Liên Chiểu', 'Khác', {
      partnerProductionType: null,
      quantity: null,
      frequency: 'irregular',
    }),
  ],
  secondaryMaterialNeeds: [
    { byproductType: 'Phôi thép vụn', purpose: 'Nấu lại' },
    { byproductType: 'Mùn cưa', purpose: null },
  ],
};

describe('toByproductExchangeSection', () => {
  it('reads every field of a completed step 5', () => {
    expect(toByproductExchangeSection(record)).toEqual({
      hasExchanged: 'yes',
      exchangePartners: [
        {
          name: 'Công ty Giấy Hòa Khánh',
          industry: 'Sản xuất bao bì',
          volume: 12.5,
          frequency: 'monthly',
          exchangeType: 'commercial',
        },
        {
          name: 'Công ty Nhựa Liên Chiểu',
          industry: '',
          volume: null,
          frequency: 'irregular',
          exchangeType: 'other',
        },
      ],
      demandRows: [
        { material: 'Phôi thép vụn', purpose: 'Nấu lại' },
        { material: 'Mùn cưa', purpose: '' },
      ],
      barriers: ['logistics', 'other'],
      barrierOther: 'Chưa có kho trung chuyển',
      barrierNotes: 'Cần điểm tập kết chung',
      sharePublic: true,
      platformFeatures: ['matching', 'ghg'],
      platformFeatureOther: '',
    });
  });

  it.each([
    ['Mua bán', 'commercial'],
    ['Miễn phí', 'free'],
    ['Khác', 'other'],
    ['Hỗ trợ cước', null],
    ['Mua bán thương mại', null],
    [null, null],
  ] as const)('reads the exchange type %s as %s', (label, code) => {
    const section = toByproductExchangeSection({
      ...record,
      byproductExchanges: [partner('A', label)],
    });
    expect(section.exchangePartners[0]?.exchangeType).toBe(code);
  });

  it('returns null for an unknown exchange frequency', () => {
    const section = toByproductExchangeSection({
      ...record,
      byproductExchanges: [partner('A', 'Khác', { frequency: 'daily' })],
    });
    expect(section.exchangePartners[0]?.frequency).toBeNull();
  });

  it('returns empty values when nothing is stored', () => {
    expect(
      toByproductExchangeSection({
        solidWaste: null,
        byproductExchanges: [],
        secondaryMaterialNeeds: [],
      }),
    ).toEqual({
      hasExchanged: null,
      exchangePartners: [],
      demandRows: [],
      barriers: [],
      barrierOther: '',
      barrierNotes: '',
      sharePublic: null,
      platformFeatures: [],
      platformFeatureOther: '',
    });
  });
});
