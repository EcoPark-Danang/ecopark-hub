import { describe, expect, it } from 'vitest';

import { Prisma } from '@generated/prisma/client.js';

import {
  type GeneralProductionRecord,
  toGeneralProductionSection,
} from './general-production.section.js';

const decimal = (value: string) => new Prisma.Decimal(value);

const empty: GeneralProductionRecord = {
  reporterName: null,
  reporterTitle: null,
  reporterPhone: null,
  business: {
    name: 'Công ty A',
    taxCode: '0401234567',
    address: null,
    zone: { name: 'KCN Hòa Khánh' },
  },
  productionInfo: null,
  resourceCost: null,
  fuelUsage: [],
};

const fuel = (
  fuelName: string,
  quantity: string | null,
  unit = 'tấn/tháng',
) => ({
  fuelName,
  quantity: quantity === null ? null : decimal(quantity),
  unit,
});

describe('toGeneralProductionSection', () => {
  it('reads every field of a completed step 1 back into the form payload', () => {
    const section = toGeneralProductionSection({
      reporterName: 'Nguyễn Văn A',
      reporterTitle: 'Phòng Môi trường',
      reporterPhone: '0900000000',
      business: {
        name: 'Công ty A',
        taxCode: '0401234567',
        address: '12 Đường số 3',
        zone: { name: 'KCN Hòa Khánh' },
      },
      productionInfo: {
        businessSector: 'Thép cán nóng',
        totalEmployees: 120,
        fullTimeWorkers: 100,
        seasonalWorkers: 15,
        otherWorkers: 5,
        materialsDescription: 'Thép cán nóng (350 tấn/tháng)',
        plantCapacity: decimal('25000.5'),
        plantCapacityUnit: 'sản phẩm/tháng',
      },
      resourceCost: {
        waterSource: 'Nước máy KCN',
        cleanWaterM3: decimal('1250.5'),
        electricityKwh: decimal('32500'),
        renewableEnergyKw: decimal('1200.25'),
        boilerCapacityTonPerHour: decimal('2.5'),
        energyCostElectricityVnd: decimal('65000000.5'),
        energyCostFuelVnd: decimal('12000000'),
        recyclingRevenueVnd: decimal('3000000'),
        environmentalDamageCost: 'Không đáng kể',
      },
      fuelUsage: [
        fuel('coal:Than cám 4a', '10.1234'),
        fuel('biomass', '3'),
        fuel('lpg', '450', 'kg/tháng'),
        fuel('diesel', '120.5', 'lít/tháng'),
        fuel('other:Dầu ăn: đã qua sử dụng', '7', 'thùng/tháng'),
      ],
    });

    expect(section).toEqual({
      businessName: 'Công ty A',
      taxCode: '0401234567',
      industrialPark: 'KCN Hòa Khánh',
      address: '12 Đường số 3',
      contactName: 'Nguyễn Văn A',
      titleDepartment: 'Phòng Môi trường',
      phone: '0900000000',
      productionField: 'Thép cán nóng',
      totalEmployees: 120,
      officialEmployees: 100,
      seasonalEmployees: 15,
      otherEmployees: 5,
      materials: 'Thép cán nóng (350 tấn/tháng)',
      capacityQuantity: 25000.5,
      capacityUnit: 'sản phẩm/tháng',
      cleanWaterSource: 'Nước máy KCN',
      cleanWaterMonthly: 1250.5,
      gridElectricityMonthly: 32500,
      renewableElectricityMonthly: 1200.25,
      boilerCapacity: 2.5,
      coalType: 'Than cám 4a',
      coalMonthly: 10.1234,
      biomassMonthly: 3,
      lpgMonthly: 450,
      dieselMonthly: 120.5,
      otherFuelName: 'Dầu ăn: đã qua sử dụng',
      otherFuelMonthly: 7,
      otherFuelUnit: 'thùng/tháng',
      electricityCostMonthly: 65000000.5,
      fuelCostMonthly: 12000000,
      recycledRevenueMonthly: 3000000,
      environmentalDamageCost: 'Không đáng kể',
    });
  });

  it('returns empty text and null numbers for values that were not stored', () => {
    expect(toGeneralProductionSection(empty)).toEqual({
      businessName: 'Công ty A',
      taxCode: '0401234567',
      industrialPark: 'KCN Hòa Khánh',
      address: '',
      contactName: '',
      titleDepartment: '',
      phone: '',
      productionField: '',
      totalEmployees: null,
      officialEmployees: null,
      seasonalEmployees: null,
      otherEmployees: null,
      materials: '',
      capacityQuantity: null,
      capacityUnit: '',
      cleanWaterSource: '',
      cleanWaterMonthly: null,
      gridElectricityMonthly: null,
      renewableElectricityMonthly: null,
      boilerCapacity: null,
      coalType: '',
      coalMonthly: null,
      biomassMonthly: null,
      lpgMonthly: null,
      dieselMonthly: null,
      otherFuelName: '',
      otherFuelMonthly: null,
      otherFuelUnit: '',
      electricityCostMonthly: null,
      fuelCostMonthly: null,
      recycledRevenueMonthly: null,
      environmentalDamageCost: '',
    });
  });

  it('reads a coal row without a type and an other-fuel row without a unit', () => {
    const section = toGeneralProductionSection({
      ...empty,
      fuelUsage: [
        fuel('coal', '4'),
        { fuelName: 'other:Củi', quantity: decimal('2'), unit: null },
      ],
    });
    expect(section).toMatchObject({
      coalType: '',
      coalMonthly: 4,
      otherFuelName: 'Củi',
      otherFuelMonthly: 2,
      otherFuelUnit: '',
    });
  });

  it('keeps a zero plant capacity instead of treating it as missing', () => {
    const section = toGeneralProductionSection({
      ...empty,
      productionInfo: {
        businessSector: null,
        totalEmployees: null,
        fullTimeWorkers: null,
        seasonalWorkers: null,
        otherWorkers: null,
        materialsDescription: null,
        plantCapacity: decimal('0'),
        plantCapacityUnit: null,
      },
    });
    expect(section).toMatchObject({ capacityQuantity: 0, capacityUnit: '' });
  });

  it('keeps the first row of a slot and ignores unknown slots', () => {
    const section = toGeneralProductionSection({
      ...empty,
      fuelUsage: [
        fuel('gas', '9'),
        fuel('lpg', '1', 'kg/tháng'),
        fuel('lpg', '2', 'kg/tháng'),
      ],
    });
    expect(section).toMatchObject({ lpgMonthly: 1, coalMonthly: null });
  });
});
