import { describe, expect, it } from 'vitest';

import { fromStep4Section, step4SolidWasteSchema } from './step4-solid-waste';

const emptyGroup = { rows: [] };

const validValues = {
  ordinaryWaste: 1,
  hazardousWaste: 2,
  byproductWaste: 3,
  ordinaryGroups: {
    organic: {
      rows: [{ category: 'Bùn thải', amount: 1, handling: 'Ủ phân' }],
    },
    recyclable: emptyGroup,
    productionScrap: emptyGroup,
    other: emptyGroup,
  },
  hazardousRows: [
    { category: 'Giẻ lau dính dầu', amount: 1, handling: 'Đơn vị CTNH' },
  ],
  storageArea: 10,
  equipment: [
    { name: 'Thùng chứa', ordinaryCount: 2, hazardousCount: 1, note: '' },
  ],
  ordinaryContract: 'signed',
  ordinaryCollector: 'Đơn vị thu gom',
  ordinaryFrequency: 'Hàng tuần',
  hazardousContract: 'signed',
  hazardousCollector: 'Đơn vị CTNH',
  hazardousFrequency: 'Hàng tháng',
};

describe('step4SolidWasteSchema', () => {
  it('accepts the grouped solid waste data shape', () => {
    expect(step4SolidWasteSchema.safeParse(validValues).success).toBe(true);
  });

  it('accepts a business without hazardous recyclables or storage equipment', () => {
    expect(
      step4SolidWasteSchema.safeParse({
        ...validValues,
        hazardousRows: [],
        equipment: [],
      }).success,
    ).toBe(true);
  });
});

describe('step 4 section mapping', () => {
  it('restores rows and keeps empty collector texts', () => {
    const restored = fromStep4Section(
      {
        ordinaryWaste: undefined,
        hazardousWaste: undefined,
        byproductWaste: undefined,
        ordinaryGroups: {
          organic: { rows: [] },
          recyclable: { rows: [] },
          productionScrap: { rows: [] },
          other: { rows: [] },
        },
        hazardousRows: [],
        storageArea: undefined,
        equipment: [],
        ordinaryContract: 'signed',
        ordinaryCollector: '',
        ordinaryFrequency: '',
        hazardousContract: 'signed',
        hazardousCollector: '',
        hazardousFrequency: '',
      },
      {
        ordinaryWaste: 12,
        hazardousRows: [{ category: 'Dầu thải', amount: 5, handling: '' }],
        hazardousContract: 'not_signed',
        hazardousCollector: null,
      },
    );

    expect(restored).toMatchObject({
      ordinaryWaste: 12,
      hazardousWaste: undefined,
      hazardousRows: [{ category: 'Dầu thải', amount: 5, handling: '' }],
      hazardousContract: 'not_signed',
      hazardousCollector: '',
    });
  });
});
