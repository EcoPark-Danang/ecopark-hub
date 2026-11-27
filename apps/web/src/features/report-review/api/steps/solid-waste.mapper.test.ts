import { describe, expect, it } from 'vitest';

import { toReviewStep4 } from './solid-waste.mapper';

describe('toReviewStep4', () => {
  it('maps waste groups and treats a signed contract as collected', () => {
    expect(
      toReviewStep4({
        ordinaryWaste: 14,
        ordinaryGroups: {
          organic: { rows: [] },
          recyclable: { rows: [] },
          productionScrap: {
            rows: [{ category: 'Vụn thép', amount: 4900, handling: '' }],
          },
          other: { rows: [] },
        },
        equipment: [
          { name: 'Thùng 240L', ordinaryCount: 2, hazardousCount: 1, note: '' },
        ],
        ordinaryContract: 'signed',
        ordinaryCollector: 'URENCO',
        hazardousContract: 'not_signed',
      }),
    ).toMatchObject({
      totals: { ordinaryTonsPerMonth: 14, hazardousTonsPerMonth: null },
      ordinaryGroups: {
        production_scrap: [
          {
            wasteType: 'Vụn thép',
            quantityKgPerMonth: 4900,
            treatmentMethod: null,
          },
        ],
      },
      storage: {
        equipment: [
          {
            binType: 'Thùng 240L',
            ordinaryCount: 2,
            hazardousCount: 1,
            note: null,
          },
        ],
      },
      collection: {
        ordinary: { isCollected: true, collectorName: 'URENCO' },
        hazardous: { isCollected: false, collectorName: null },
      },
    });
  });

  it('returns empty groups for an empty section', () => {
    expect(toReviewStep4({}).ordinaryGroups).toEqual({
      organic: [],
      recyclable: [],
      production_scrap: [],
      other: [],
    });
  });
});
