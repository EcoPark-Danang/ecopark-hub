import { describe, expect, it } from 'vitest';

import { toReviewStep1 } from './general-production.mapper';

const snapshot = { name: 'Công ty Thép', taxCode: '0400', address: 'KCN' };

describe('toReviewStep1', () => {
  it('maps form fields, keeping VND/month and kWh/month values', () => {
    const data = toReviewStep1(
      {
        businessName: 'Công ty Thép Dana-Ý',
        taxCode: '0400123456',
        industrialPark: 'KCN Hòa Khánh',
        address: '',
        contactName: 'Nguyễn Văn An',
        titleDepartment: 'HSE',
        phone: '',
        officialEmployees: 790,
        dieselMonthly: 12000,
        renewableElectricityMonthly: 12000,
        electricityCostMonthly: 7450000,
        recycledRevenueMonthly: 1500000,
      },
      snapshot,
    );

    expect(data).toMatchObject({
      business: {
        name: 'Công ty Thép Dana-Ý',
        zoneName: 'KCN Hòa Khánh',
        address: 'KCN',
      },
      reporter: { name: 'Nguyễn Văn An', title: 'HSE', phone: null },
      production: { fullTimeWorkers: 790 },
      fuels: { oilLitrePerMonth: 12000 },
      resources: { renewableElectricityKwhPerMonth: 12000 },
      costs: {
        electricityVndPerMonth: 7450000,
        fuelVndPerMonth: null,
        byproductRevenueVndPerMonth: 1500000,
      },
    });
  });

  it('falls back to the business snapshot for an empty section', () => {
    const data = toReviewStep1({}, snapshot);

    expect(data.business).toEqual({
      name: 'Công ty Thép',
      taxCode: '0400',
      zoneName: '',
      address: 'KCN',
    });
    expect(data.reporter).toBeNull();
  });
});
