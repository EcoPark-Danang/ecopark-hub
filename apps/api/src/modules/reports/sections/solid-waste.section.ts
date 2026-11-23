import {
  ORDINARY_WASTE_GROUP_KEYS,
  type SolidWasteSection,
} from '@ecopark-hub/api-contract';

import type { ReportDetailRecord } from '../reports.repository.js';
import { findCode, toNumber, toRadio } from './values.js';

export type SolidWasteRecord = Pick<
  ReportDetailRecord,
  | 'solidWaste'
  | 'solidWasteDetails'
  | 'hazardousWasteRecyclables'
  | 'wasteStorageEquipment'
  | 'wasteCollections'
>;

type GroupKey = (typeof ORDINARY_WASTE_GROUP_KEYS)[number];
type Collection = SolidWasteRecord['wasteCollections'][number];

// Labels that may be stored by older data instead of the group keys.
const GROUP_KEY_BY_LABEL: Record<string, GroupKey> = {
  'Hữu cơ': 'organic',
  'Tái chế': 'recyclable',
  'Phế phẩm': 'productionScrap',
  'CTR khác': 'other',
};

function toGroupKey(value: string): GroupKey | null {
  return (
    findCode(value, ORDINARY_WASTE_GROUP_KEYS) ??
    GROUP_KEY_BY_LABEL[value] ??
    null
  );
}

function toCollection(row: Collection | undefined) {
  return {
    contract: toRadio(row?.isCollected, 'signed', 'not_signed'),
    collector: row?.collectorName ?? '',
    frequency: row?.frequencyPeriod ?? '',
  };
}

/** Builds the completed step 4 section from the normalized tables (6.4). */
export function toSolidWasteSection(
  report: SolidWasteRecord,
): SolidWasteSection {
  const waste = report.solidWaste;
  const ordinaryGroups: SolidWasteSection['ordinaryGroups'] = {
    organic: { rows: [] },
    recyclable: { rows: [] },
    productionScrap: { rows: [] },
    other: { rows: [] },
  };
  for (const row of report.solidWasteDetails) {
    const key = toGroupKey(row.wasteGroup);
    if (!key) continue;
    ordinaryGroups[key].rows.push({
      category: row.wasteType,
      amount: toNumber(row.quantityKgPerMonth),
      handling: row.treatmentMethod ?? '',
    });
  }
  const ordinary = toCollection(
    report.wasteCollections.find((row) => row.wasteCategory === 'ordinary'),
  );
  const hazardous = toCollection(
    report.wasteCollections.find((row) => row.wasteCategory === 'hazardous'),
  );

  return {
    ordinaryWaste: toNumber(waste?.ordinaryWasteTons),
    hazardousWaste: toNumber(waste?.hazardousWasteTons),
    byproductWaste: toNumber(waste?.otherWasteTons),
    ordinaryGroups,
    hazardousRows: report.hazardousWasteRecyclables.map((row) => ({
      category: row.wasteType,
      amount: toNumber(row.quantity),
      handling: row.treatmentMethod ?? '',
    })),
    storageArea: toNumber(waste?.storageArea),
    equipment: report.wasteStorageEquipment.map((row) => ({
      name: row.binType,
      ordinaryCount: row.ordinaryBinCount,
      hazardousCount: row.hazardousBinCount,
      note: row.note ?? '',
    })),
    ordinaryContract: ordinary.contract,
    ordinaryCollector: ordinary.collector,
    ordinaryFrequency: ordinary.frequency,
    hazardousContract: hazardous.contract,
    hazardousCollector: hazardous.collector,
    hazardousFrequency: hazardous.frequency,
  };
}
