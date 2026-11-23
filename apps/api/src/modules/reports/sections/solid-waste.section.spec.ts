import { describe, expect, it } from 'vitest';

import { Prisma } from '@generated/prisma/client.js';

import {
  type SolidWasteRecord,
  toSolidWasteSection,
} from './solid-waste.section.js';

const decimal = (value: string) => new Prisma.Decimal(value);

const detail = (wasteGroup: string, wasteType: string, quantity: string) => ({
  wasteGroup,
  wasteType,
  quantityKgPerMonth: decimal(quantity),
  treatmentMethod: 'Bán phế liệu',
});

const record: SolidWasteRecord = {
  solidWaste: {
    ordinaryWasteTons: decimal('12.5'),
    hazardousWasteTons: decimal('0.75'),
    otherWasteTons: decimal('0'),
    storageArea: decimal('45.5'),
    // Step 5 columns of the shared row are not read by step 4.
    hasExchangedByproducts: true,
    exchangeBarrierCodes: ['legal'],
    barrierProposal: null,
    sharePublicData: false,
    networkFeatureCodes: [],
  },
  solidWasteDetails: [
    detail('recyclable', 'Giấy carton', '800'),
    detail('organic', 'Thức ăn thừa', '120.5'),
    detail('recyclable', 'Nhựa PET', '300'),
  ],
  hazardousWasteRecyclables: [
    {
      wasteType: 'Dầu nhớt thải',
      quantity: decimal('35'),
      treatmentMethod: null,
    },
  ],
  wasteStorageEquipment: [
    {
      binType: 'Thùng 240L',
      ordinaryBinCount: 6,
      hazardousBinCount: 2,
      note: 'Có nắp',
    },
  ],
  wasteCollections: [
    {
      wasteCategory: 'hazardous',
      isCollected: false,
      collectorName: null,
      frequencyPeriod: null,
    },
    {
      wasteCategory: 'ordinary',
      isCollected: true,
      collectorName: 'URENCO Đà Nẵng',
      frequencyPeriod: 'Cách ngày (3 lần/tuần)',
    },
  ],
};

describe('toSolidWasteSection', () => {
  it('reads every field of a completed step 4', () => {
    expect(toSolidWasteSection(record)).toEqual({
      ordinaryWaste: 12.5,
      hazardousWaste: 0.75,
      byproductWaste: 0,
      ordinaryGroups: {
        organic: {
          rows: [
            {
              category: 'Thức ăn thừa',
              amount: 120.5,
              handling: 'Bán phế liệu',
            },
          ],
        },
        recyclable: {
          rows: [
            { category: 'Giấy carton', amount: 800, handling: 'Bán phế liệu' },
            { category: 'Nhựa PET', amount: 300, handling: 'Bán phế liệu' },
          ],
        },
        productionScrap: { rows: [] },
        other: { rows: [] },
      },
      hazardousRows: [{ category: 'Dầu nhớt thải', amount: 35, handling: '' }],
      storageArea: 45.5,
      equipment: [
        {
          name: 'Thùng 240L',
          ordinaryCount: 6,
          hazardousCount: 2,
          note: 'Có nắp',
        },
      ],
      ordinaryContract: 'signed',
      ordinaryCollector: 'URENCO Đà Nẵng',
      ordinaryFrequency: 'Cách ngày (3 lần/tuần)',
      hazardousContract: 'not_signed',
      hazardousCollector: '',
      hazardousFrequency: '',
    });
  });

  it.each([
    ['Hữu cơ', 'organic'],
    ['Tái chế', 'recyclable'],
    ['Phế phẩm', 'productionScrap'],
    ['CTR khác', 'other'],
  ] as const)('reads the group label %s into %s', (label, key) => {
    const section = toSolidWasteSection({
      ...record,
      solidWasteDetails: [detail(label, 'Rác', '1')],
    });
    expect(section.ordinaryGroups[key].rows).toEqual([
      { category: 'Rác', amount: 1, handling: 'Bán phế liệu' },
    ]);
  });

  it('drops rows of an unknown group', () => {
    const section = toSolidWasteSection({
      ...record,
      solidWasteDetails: [detail('Khác lạ', 'Rác', '1')],
    });
    expect(
      Object.values(section.ordinaryGroups).flatMap((group) => group.rows),
    ).toEqual([]);
  });

  it('returns empty values when nothing is stored', () => {
    expect(
      toSolidWasteSection({
        solidWaste: null,
        solidWasteDetails: [],
        hazardousWasteRecyclables: [],
        wasteStorageEquipment: [],
        wasteCollections: [],
      }),
    ).toEqual({
      ordinaryWaste: null,
      hazardousWaste: null,
      byproductWaste: null,
      ordinaryGroups: {
        organic: { rows: [] },
        recyclable: { rows: [] },
        productionScrap: { rows: [] },
        other: { rows: [] },
      },
      hazardousRows: [],
      storageArea: null,
      equipment: [],
      ordinaryContract: null,
      ordinaryCollector: '',
      ordinaryFrequency: '',
      hazardousContract: null,
      hazardousCollector: '',
      hazardousFrequency: '',
    });
  });
});
