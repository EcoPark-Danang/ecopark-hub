import { z } from 'zod';

/**
 * Option codes shared by the six report step payloads.
 *
 * The API and FE exchange these codes; labels stay in the UI. Multi-select
 * answers are persisted as TEXT[] of these codes, with the free-text "other"
 * answer stored as `other:<text>` (see docs/database/data-dictionary.md).
 */

export const REPORT_OTHER_OPTION = 'other';

/** Step 2 */
/** Monitoring presets and the months each one stores; `other` uses a typed value. */
export const MONITORING_FREQUENCY_MONTHS = {
  '3m': 3,
  '4m': 4,
  '6m': 6,
  '12m': 12,
} as const;
export const MONITORING_FREQUENCY_CODES = [
  '3m',
  '4m',
  '6m',
  '12m',
  'other',
] as const;
export const MONITORING_CUSTOM_MONTHS_MAX = 120;
export const SUPPORT_NEED_CODES = ['finance', 'technology', 'policy'] as const;
export const LEADERSHIP_INTEREST_CODES = ['high', 'medium', 'low'] as const;

/** Step 3 */
export const DISCHARGE_MODE_CODES = [
  'direct_treatment_plant',
  'no_connection',
  'receiving_water',
] as const;
export const REUSE_PURPOSE_CODES = [
  'floor_cleaning',
  'landscaping',
  'cooling_tower',
  'main_production',
  'fire_water',
  'other',
] as const;
export const REUSE_QUALITY_STANDARD_CODES = [
  'pollutant_parameters',
  'industry_standard',
  'special',
] as const;
export const PILOT_READINESS_CODES = [
  'ready_now',
  'support_needed',
  'considering',
  'not_ready',
] as const;
export const WASTEWATER_REUSE_BARRIER_CODES = [
  'investment_cost',
  'quality_stability',
  'technology',
  'other',
] as const;

/** Step 4 */
export const ORDINARY_WASTE_GROUP_KEYS = [
  'organic',
  'recyclable',
  'productionScrap',
  'other',
] as const;

/** Step 5 */
export const EXCHANGE_FREQUENCY_CODES = [
  'weekly',
  'monthly',
  'per_batch',
  'irregular',
] as const;
/** Matches the three `exchange_type` options: Mua bán, Miễn phí, Khác. */
export const EXCHANGE_TYPE_CODES = ['commercial', 'free', 'other'] as const;
export const EXCHANGE_BARRIER_CODES = [
  'legal',
  'quality',
  'logistics',
  'data',
  'other',
] as const;
export const NETWORK_FEATURE_CODES = [
  'matching',
  'pricing',
  'ghg',
  'manifest',
  'other',
] as const;

/** Step 6 */
export const AIR_EMISSION_SOURCE_CODES = [
  'boiler',
  'fuel_combustion',
  'coating',
  'chemical',
  'other',
] as const;
export const EMISSION_REDUCTION_MEASURE_CODES = [
  'energy_saving',
  'heat_reuse',
  'renewable_energy',
  'gas_recovery',
  'other',
  'none',
] as const;

export const reusePurposeSchema = z.enum(REUSE_PURPOSE_CODES);
export const wastewaterReuseBarrierSchema = z.enum(
  WASTEWATER_REUSE_BARRIER_CODES,
);
export const exchangeBarrierSchema = z.enum(EXCHANGE_BARRIER_CODES);
export const networkFeatureSchema = z.enum(NETWORK_FEATURE_CODES);
export const airEmissionSourceSchema = z.enum(AIR_EMISSION_SOURCE_CODES);
export const emissionReductionMeasureSchema = z.enum(
  EMISSION_REDUCTION_MEASURE_CODES,
);
