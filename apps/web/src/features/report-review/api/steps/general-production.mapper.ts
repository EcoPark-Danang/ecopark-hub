import type { GeneralProductionSection } from '@ecopark-hub/api-contract';

import type { ReviewStep1GeneralProductionData } from '../../types';
import { text } from './values';

type BusinessSnapshot = {
  name: string;
  taxCode: string;
  address: string | null;
};

/**
 * Step 1 review data from the `general-production` section. The business
 * snapshot fills in identity fields the section left empty.
 */
export function toReviewStep1(
  s: Partial<GeneralProductionSection>,
  snapshot: BusinessSnapshot | null,
): ReviewStep1GeneralProductionData {
  return {
    business: {
      name: text(s.businessName) ?? snapshot?.name ?? '',
      taxCode: text(s.taxCode) ?? snapshot?.taxCode ?? '',
      zoneName: s.industrialPark ?? '',
      address: text(s.address) ?? snapshot?.address ?? null,
    },
    reporter: text(s.contactName)
      ? {
          name: s.contactName ?? '',
          title: text(s.titleDepartment),
          phone: text(s.phone),
        }
      : null,
    production: {
      sector: text(s.productionField),
      totalEmployees: s.totalEmployees ?? null,
      fullTimeWorkers: s.officialEmployees ?? null,
      seasonalWorkers: s.seasonalEmployees ?? null,
      otherWorkers: s.otherEmployees ?? null,
      materials: s.materials ?? '',
      plantCapacity: {
        quantity: s.capacityQuantity ?? null,
        unit: s.capacityUnit ?? '',
      },
    },
    resources: {
      gridElectricityKwhPerMonth: s.gridElectricityMonthly ?? null,
      renewableElectricityKwhPerMonth: s.renewableElectricityMonthly ?? null,
      cleanWaterM3PerMonth: s.cleanWaterMonthly ?? null,
      boilerCapacityTonPerHour: s.boilerCapacity ?? null,
    },
    fuels: {
      coalTonPerMonth: s.coalMonthly ?? null,
      biomassTonPerMonth: s.biomassMonthly ?? null,
      lpgKgPerMonth: s.lpgMonthly ?? null,
      oilLitrePerMonth: s.dieselMonthly ?? null,
    },
    costs: {
      electricityVndPerMonth: s.electricityCostMonthly ?? null,
      fuelVndPerMonth: s.fuelCostMonthly ?? null,
      byproductRevenueVndPerMonth: s.recycledRevenueMonthly ?? null,
    },
  };
}
