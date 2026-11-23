import type { GeneralProductionSection } from '@ecopark-hub/api-contract';

import type { Prisma } from '@generated/prisma/client.js';

import type { ReportDetailRecord } from '../reports.repository.js';

export type GeneralProductionRecord = Pick<
  ReportDetailRecord,
  | 'reporterName'
  | 'reporterTitle'
  | 'reporterPhone'
  | 'business'
  | 'productionInfo'
  | 'resourceCost'
  | 'fuelUsage'
>;

type FuelRow = GeneralProductionRecord['fuelUsage'][number];

// Values are DECIMAL(18, 4) at most, which a JS number holds exactly enough.
function toNumber(value: Prisma.Decimal | null | undefined): number | null {
  return value ? value.toNumber() : null;
}

// `fuel_name` is `<slot>` or `<slot>:<text>`; the text may contain colons.
function splitFuelName(fuelName: string): { slot: string; text: string } {
  const separator = fuelName.indexOf(':');
  return separator === -1
    ? { slot: fuelName, text: '' }
    : {
        slot: fuelName.slice(0, separator),
        text: fuelName.slice(separator + 1),
      };
}

function fuelSlots(rows: FuelRow[]) {
  const slots = new Map<string, FuelRow & { text: string }>();
  for (const row of rows) {
    const { slot, text } = splitFuelName(row.fuelName);
    // The API allows one row per slot; keep the first if data breaks that.
    if (!slots.has(slot)) slots.set(slot, { ...row, text });
  }
  return slots;
}

/** Builds the completed step 1 section from the normalized tables (6.1). */
export function toGeneralProductionSection(
  report: GeneralProductionRecord,
): GeneralProductionSection {
  const { business, productionInfo: production, resourceCost: cost } = report;
  const fuels = fuelSlots(report.fuelUsage);
  const coal = fuels.get('coal');
  const other = fuels.get('other');

  return {
    businessName: business.name,
    taxCode: business.taxCode,
    industrialPark: business.zone.name,
    address: business.address ?? '',
    contactName: report.reporterName ?? '',
    titleDepartment: report.reporterTitle ?? '',
    phone: report.reporterPhone ?? '',
    productionField: production?.businessSector ?? '',
    totalEmployees: production?.totalEmployees ?? null,
    officialEmployees: production?.fullTimeWorkers ?? null,
    seasonalEmployees: production?.seasonalWorkers ?? null,
    otherEmployees: production?.otherWorkers ?? null,
    materials: production?.materialsDescription ?? '',
    capacityQuantity: toNumber(production?.plantCapacity),
    capacityUnit: production?.plantCapacityUnit ?? '',
    cleanWaterSource: cost?.waterSource ?? '',
    cleanWaterMonthly: toNumber(cost?.cleanWaterM3),
    gridElectricityMonthly: toNumber(cost?.electricityKwh),
    renewableElectricityMonthly: toNumber(cost?.renewableEnergyKw),
    boilerCapacity: toNumber(cost?.boilerCapacityTonPerHour),
    coalType: coal?.text ?? '',
    coalMonthly: toNumber(coal?.quantity),
    biomassMonthly: toNumber(fuels.get('biomass')?.quantity),
    lpgMonthly: toNumber(fuels.get('lpg')?.quantity),
    dieselMonthly: toNumber(fuels.get('diesel')?.quantity),
    otherFuelName: other?.text ?? '',
    otherFuelMonthly: toNumber(other?.quantity),
    otherFuelUnit: other?.unit ?? '',
    electricityCostMonthly: toNumber(cost?.energyCostElectricityVnd),
    fuelCostMonthly: toNumber(cost?.energyCostFuelVnd),
    recycledRevenueMonthly: toNumber(cost?.recyclingRevenueVnd),
    environmentalDamageCost: cost?.environmentalDamageCost ?? '',
  };
}
