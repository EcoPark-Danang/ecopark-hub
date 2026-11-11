import { describe, expect, it } from 'vitest';

import { solidWasteReportSchema } from './report-step-solid-waste';

describe('solidWasteReportSchema', () => {
  it('accepts the structured waste data shape', () => {
    expect(
      solidWasteReportSchema.parse({
        ordinaryWaste: 1,
        hazardousWaste: 2,
        byproductWaste: 3,
        ordinaryRows: [{ category: 'Carton', amount: 1, handling: 'Recycle' }],
        hazardousRows: [
          { category: 'Oil rag', amount: 1, handling: 'Licensed vendor' },
        ],
        ordinaryArea: 10,
        hazardousArea: 4,
        equipment: [
          { name: 'Bin', ordinaryCount: 2, hazardousCount: 1, note: '' },
        ],
        ordinaryContract: 'signed',
        ordinaryCollector: 'Collector',
        ordinaryFrequency: 'Weekly',
        hazardousContract: 'signed',
        hazardousCollector: 'Licensed',
        hazardousFrequency: 'Monthly',
      }),
    ).toBeTruthy();
  });
});
