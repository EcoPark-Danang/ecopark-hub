import {
  AIR_EMISSION_SOURCE_CODES,
  DISCHARGE_MODE_CODES,
  EMISSION_REDUCTION_MEASURE_CODES,
  EXCHANGE_BARRIER_CODES,
  EXCHANGE_FREQUENCY_CODES,
  EXCHANGE_TYPE_CODES,
  LEADERSHIP_INTEREST_CODES,
  MONITORING_FREQUENCY_CODES,
  MONITORING_FREQUENCY_MONTHS,
  NETWORK_FEATURE_CODES,
  ORDINARY_WASTE_GROUP_KEYS,
  PILOT_READINESS_CODES,
  REPORT_OTHER_OPTION,
  REUSE_PURPOSE_CODES,
  REUSE_QUALITY_STANDARD_CODES,
  SUPPORT_NEED_CODES,
  WASTEWATER_REUSE_BARRIER_CODES,
  emissionReductionMeasureSchema,
  exchangeBarrierSchema,
} from './report-options.js';
import { describe, expect, it } from 'vitest';

const allOptionLists: ReadonlyArray<ReadonlyArray<string>> = [
  MONITORING_FREQUENCY_CODES,
  SUPPORT_NEED_CODES,
  LEADERSHIP_INTEREST_CODES,
  DISCHARGE_MODE_CODES,
  REUSE_PURPOSE_CODES,
  REUSE_QUALITY_STANDARD_CODES,
  PILOT_READINESS_CODES,
  WASTEWATER_REUSE_BARRIER_CODES,
  ORDINARY_WASTE_GROUP_KEYS,
  EXCHANGE_FREQUENCY_CODES,
  EXCHANGE_TYPE_CODES,
  EXCHANGE_BARRIER_CODES,
  NETWORK_FEATURE_CODES,
  AIR_EMISSION_SOURCE_CODES,
  EMISSION_REDUCTION_MEASURE_CODES,
];

describe('report option codes', () => {
  it('offers the three exchange types of the exchange_type option seed', () => {
    expect(EXCHANGE_TYPE_CODES).toEqual(['commercial', 'free', 'other']);
  });

  it('keeps every option list free of duplicates and of the "other:" prefix', () => {
    for (const codes of allOptionLists) {
      expect(new Set(codes).size).toBe(codes.length);
      for (const code of codes) {
        expect(code).not.toContain(':');
      }
    }
  });

  it('offers a free-text "other" option on every multi-select list', () => {
    const multiSelectWithOther = [
      REUSE_PURPOSE_CODES,
      WASTEWATER_REUSE_BARRIER_CODES,
      EXCHANGE_BARRIER_CODES,
      NETWORK_FEATURE_CODES,
      AIR_EMISSION_SOURCE_CODES,
      EMISSION_REDUCTION_MEASURE_CODES,
    ];

    for (const codes of multiSelectWithOther) {
      expect(codes).toContain(REPORT_OTHER_OPTION);
    }
  });

  it('maps every monitoring preset to a number of months', () => {
    const presets = MONITORING_FREQUENCY_CODES.filter(
      (code) => code !== 'other',
    );
    expect(Object.keys(MONITORING_FREQUENCY_MONTHS)).toEqual(presets);
  });

  it('rejects unknown codes and stored "other:<text>" values', () => {
    expect(exchangeBarrierSchema.safeParse('legal').success).toBe(true);
    expect(exchangeBarrierSchema.safeParse('other:Kho bãi').success).toBe(
      false,
    );
    expect(emissionReductionMeasureSchema.safeParse('none').success).toBe(true);
  });
});
