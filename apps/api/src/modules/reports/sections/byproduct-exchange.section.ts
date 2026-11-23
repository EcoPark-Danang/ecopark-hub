import {
  type ByproductExchangeSection,
  EXCHANGE_BARRIER_CODES,
  EXCHANGE_FREQUENCY_CODES,
  type EXCHANGE_TYPE_CODES,
  NETWORK_FEATURE_CODES,
} from '@ecopark-hub/api-contract';

import type { ReportDetailRecord } from '../reports.repository.js';
import { findCode, readStoredOptions, toNumber, toRadio } from './values.js';

export type ByproductExchangeRecord = Pick<
  ReportDetailRecord,
  'solidWaste' | 'byproductExchanges' | 'secondaryMaterialNeeds'
>;

type ExchangeType = (typeof EXCHANGE_TYPE_CODES)[number];

/**
 * `exchange_type_id` points to an `exchange_type` option of `option_lists`,
 * which stores the label without a code column.
 */
const EXCHANGE_TYPE_BY_LABEL: Record<string, ExchangeType> = {
  'Mua bán': 'commercial',
  'Miễn phí': 'free',
  Khác: 'other',
};

function toExchangeType(label: string | undefined): ExchangeType | null {
  return label ? (EXCHANGE_TYPE_BY_LABEL[label] ?? null) : null;
}

/** Builds the completed step 5 section from the normalized tables (6.5). */
export function toByproductExchangeSection(
  report: ByproductExchangeRecord,
): ByproductExchangeSection {
  const waste = report.solidWaste;
  const barriers = readStoredOptions(
    waste?.exchangeBarrierCodes,
    EXCHANGE_BARRIER_CODES,
  );
  const features = readStoredOptions(
    waste?.networkFeatureCodes,
    NETWORK_FEATURE_CODES,
  );

  return {
    hasExchanged: toRadio(waste?.hasExchangedByproducts, 'yes', 'no'),
    exchangePartners: report.byproductExchanges.map((row) => ({
      name: row.partnerBusinessName,
      industry: row.partnerProductionType ?? '',
      volume: toNumber(row.quantity),
      frequency: findCode(row.frequency, EXCHANGE_FREQUENCY_CODES),
      exchangeType: toExchangeType(row.exchangeType?.value),
    })),
    demandRows: report.secondaryMaterialNeeds.map((row) => ({
      material: row.byproductType,
      purpose: row.purpose ?? '',
    })),
    barriers: barriers.codes,
    barrierOther: barriers.other,
    barrierNotes: waste?.barrierProposal ?? '',
    sharePublic: waste?.sharePublicData ?? null,
    platformFeatures: features.codes,
    platformFeatureOther: features.other,
  };
}
