import type {
  SolidWasteRow,
  SolidWasteSection,
} from '@ecopark-hub/api-contract';

import type {
  ReviewSolidWasteRow,
  ReviewStep4SolidWasteData,
  ReviewWasteCollection,
} from '../../types';
import { text } from './values';

function toWasteRows(rows: SolidWasteRow[] | undefined): ReviewSolidWasteRow[] {
  return (rows ?? []).map((row) => ({
    wasteType: row.category,
    quantityKgPerMonth: row.amount,
    treatmentMethod: text(row.handling),
  }));
}

function toCollection(
  contract: 'signed' | 'not_signed' | null | undefined,
  collector: string | undefined,
  frequency: string | undefined,
): ReviewWasteCollection {
  return {
    isCollected: contract === 'signed',
    collectorName: text(collector),
    frequency: text(frequency),
  };
}

/** Step 4 review data; a signed collection contract means collected. */
export function toReviewStep4(
  s: Partial<SolidWasteSection>,
): ReviewStep4SolidWasteData {
  const groups = s.ordinaryGroups;

  return {
    totals: {
      ordinaryTonsPerMonth: s.ordinaryWaste ?? null,
      hazardousTonsPerMonth: s.hazardousWaste ?? null,
      otherTonsPerMonth: s.byproductWaste ?? null,
    },
    ordinaryGroups: {
      organic: toWasteRows(groups?.organic.rows),
      recyclable: toWasteRows(groups?.recyclable.rows),
      production_scrap: toWasteRows(groups?.productionScrap.rows),
      other: toWasteRows(groups?.other.rows),
    },
    hazardousRecyclables: toWasteRows(s.hazardousRows),
    storage: {
      areaM2: s.storageArea ?? null,
      equipment: (s.equipment ?? []).map((item) => ({
        binType: item.name,
        ordinaryCount: item.ordinaryCount,
        hazardousCount: item.hazardousCount,
        note: text(item.note),
      })),
    },
    collection: {
      ordinary: toCollection(
        s.ordinaryContract,
        s.ordinaryCollector,
        s.ordinaryFrequency,
      ),
      hazardous: toCollection(
        s.hazardousContract,
        s.hazardousCollector,
        s.hazardousFrequency,
      ),
    },
  };
}
