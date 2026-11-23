import { z } from 'zod';

import {
  DISCHARGE_MODE_CODES,
  EXCHANGE_FREQUENCY_CODES,
  EXCHANGE_TYPE_CODES,
  LEADERSHIP_INTEREST_CODES,
  MONITORING_CUSTOM_MONTHS_MAX,
  MONITORING_FREQUENCY_CODES,
  PILOT_READINESS_CODES,
  REPORT_OTHER_OPTION,
  REUSE_QUALITY_STANDARD_CODES,
  type ReportStepKey,
  SUPPORT_NEED_CODES,
  airEmissionSourceSchema,
  emissionReductionMeasureSchema,
  exchangeBarrierSchema,
  networkFeatureSchema,
  reusePurposeSchema,
  wastewaterReuseBarrierSchema,
} from '@ecopark-hub/api-contract';

const yesNo = z.enum(['yes', 'no']);
const coChua = z.enum(['co', 'chua']);
const count = z.int32().nonnegative();
const measurement = withDecimalScale(z.number().nonnegative().lt(1e14), 4);
const decimal2 = withDecimalScale(z.number().nonnegative().lt(1e16), 2);
const percentage = withDecimalScale(z.number().min(0).max(100), 2);
const otherText = z.string().max(500).optional();

function withDecimalScale(schema: z.ZodNumber, scale: number) {
  return schema.refine((value) => {
    const [significand = '', exponent = '0'] = value.toString().split('e');
    const fractionalDigits = significand.split('.')[1]?.length ?? 0;
    return fractionalDigits - Number(exponent) <= scale;
  }, `Expected at most ${scale} decimal places.`);
}

const draftTextByFullSchema = new WeakMap<z.core.$ZodType, z.ZodString>();

function requiredText(maxLength: number) {
  const text = z.string().max(maxLength);
  const required = text.refine(isNonBlank, 'Required.');
  draftTextByFullSchema.set(required, text);
  return required;
}

function isNonBlank(value: string | undefined): boolean {
  return Boolean(value?.trim());
}

export function deepPartialReportStep(schema: z.ZodObject) {
  return z.strictObject(
    Object.fromEntries(
      Object.entries(schema.shape).map(([key, member]) => [
        key,
        z.optional(toDraftMember(member)),
      ]),
    ),
  );
}

function toDraftMember(schema: z.core.$ZodType): z.core.$ZodType {
  // Rebuild containers so completion-only checks and row minimums are dropped.
  // Keep field-local validators, including upper text lengths and numeric bounds.
  if (schema instanceof z.ZodObject) return deepPartialReportStep(schema);
  if (schema instanceof z.ZodArray)
    return z.array(toDraftMember(schema.element));
  if (schema instanceof z.ZodOptional)
    return z.optional(toDraftMember(schema.unwrap()));
  if (schema instanceof z.ZodNullable)
    return z.nullable(toDraftMember(schema.unwrap()));
  return draftTextByFullSchema.get(schema) ?? schema;
}

function issue(
  context: z.RefinementCtx,
  path: string | (string | number)[],
  message = 'Required.',
) {
  context.addIssue({
    code: 'custom',
    path: typeof path === 'string' ? [path] : path,
    message,
  });
}

function checkOther(
  context: z.RefinementCtx,
  codes: readonly string[] | undefined,
  text: string | undefined,
  field: string,
) {
  if (codes?.includes(REPORT_OTHER_OPTION) && !isNonBlank(text)) {
    issue(context, field);
  }
}

const generalProduction = z
  .strictObject({
    businessName: z.string().optional(),
    taxCode: z.string().optional(),
    industrialPark: z.string().optional(),
    address: z.string().nullable().optional(),
    contactName: requiredText(200),
    titleDepartment: z.string().max(100).optional(),
    phone: requiredText(30),
    productionField: requiredText(500),
    totalEmployees: count,
    officialEmployees: count,
    seasonalEmployees: count.nullish(),
    otherEmployees: count.nullish(),
    materials: requiredText(255),
    capacityQuantity: measurement,
    capacityUnit: requiredText(100),
    cleanWaterSource: requiredText(255),
    cleanWaterMonthly: measurement,
    gridElectricityMonthly: measurement,
    renewableElectricityMonthly: measurement.nullish(),
    boilerCapacity: measurement.nullish(),
    coalType: z.string().max(90).optional(),
    coalMonthly: measurement.nullish(),
    biomassMonthly: measurement.nullish(),
    lpgMonthly: measurement.nullish(),
    dieselMonthly: measurement.nullish(),
    otherFuelName: z.string().max(90).optional(),
    otherFuelMonthly: measurement.nullish(),
    otherFuelUnit: z.string().max(50).optional(),
    electricityCostMonthly: decimal2,
    fuelCostMonthly: decimal2.nullish(),
    recycledRevenueMonthly: decimal2.nullish(),
    environmentalDamageCost: z.string().optional(),
  })
  .superRefine((data, context) => {
    if (data.otherFuelMonthly == null) return;
    if (!isNonBlank(data.otherFuelName)) issue(context, 'otherFuelName');
    if (!isNonBlank(data.otherFuelUnit)) issue(context, 'otherFuelUnit');
  });

const environment = z
  .strictObject({
    environmentalDocument: z.enum(['da_co', 'chua_co']),
    environmentalPermit: z.enum(['da_cap', 'chua_co']),
    iso14001: z.enum(['da_chung_nhan', 'chua_ap_dung']),
    cleanProduction: z.enum(['da_trien_khai', 'chua_tham_gia']),
    regularMonitoring: coChua,
    monitoringFrequency: z.enum(MONITORING_FREQUENCY_CODES).nullish(),
    monitoringCustomMonths: z.number().nullish(),
    monitoringParameters: z.string().optional(),
    automaticConnection: coChua,
    eipKnowledge: z.enum(['well_known', 'unknown']),
    leadershipInterest: z.enum(LEADERSHIP_INTEREST_CODES),
    readinessJoin: yesNo,
    readinessReason: z.string().optional(),
    supportNeeds: z.array(z.enum(SUPPORT_NEED_CODES)),
  })
  .superRefine((data, context) => {
    if (data.regularMonitoring !== 'co') return;
    if (data.monitoringFrequency == null) issue(context, 'monitoringFrequency');
    if (data.monitoringFrequency !== REPORT_OTHER_OPTION) return;

    const months = data.monitoringCustomMonths;
    if (months == null) {
      issue(context, 'monitoringCustomMonths');
    } else if (
      !Number.isInteger(months) ||
      months < 1 ||
      months > MONITORING_CUSTOM_MONTHS_MAX
    ) {
      issue(
        context,
        'monitoringCustomMonths',
        `Expected an integer from 1 to ${MONITORING_CUSTOM_MONTHS_MAX}.`,
      );
    }
  });

const processRow = z.strictObject({
  stage: requiredText(255),
  percentage,
});

const treatmentSystem = z.strictObject({
  name: requiredText(255),
  capacity: measurement.nullable(),
});

const wastewaterPollutant = z.strictObject({
  parameter: requiredText(100),
  unit: z.string().max(50),
  influent: measurement.nullable(),
  effluent: measurement.nullable(),
  standard: z.string().max(500),
});

const wastewater = z
  .strictObject({
    wastewaterFlow: measurement.positive(),
    processRows: z.array(processRow).min(1),
    treatmentCapacity: measurement,
    treatmentSystems: z.array(treatmentSystem).min(1),
    pollutants: z.array(wastewaterPollutant).min(1),
    operatingCost: decimal2.nullish(),
    dischargeMode: z.enum(DISCHARGE_MODE_CODES),
    reuseDemand: yesNo,
    reuseVolume: measurement.nullish(),
    reusePurposes: z.array(reusePurposeSchema).optional(),
    reusePurposeOther: otherText,
    qualityStandard: z.enum(REUSE_QUALITY_STANDARD_CODES).nullish(),
    pollutantQuality: z.string().optional(),
    industryQuality: z.string().optional(),
    specialQuality: z.string().optional(),
    maxReuseCost: decimal2.nullish(),
    pilotReadiness: z.enum(PILOT_READINESS_CODES).nullish(),
    obstacles: z.array(wastewaterReuseBarrierSchema).optional(),
    obstaclesOther: otherText,
  })
  .superRefine((data, context) => {
    // Use integer hundredths so both 99.99 and 100.01 are within tolerance.
    const total = data.processRows.reduce(
      (sum, row) => sum + Math.round(row.percentage * 100),
      0,
    );
    if (Math.abs(total - 10_000) > 1) {
      issue(context, 'processRows', 'The process shares must total 100%.');
    }

    if (data.reuseDemand !== 'yes') return;
    if (data.reuseVolume == null || data.reuseVolume <= 0) {
      issue(context, 'reuseVolume', 'Expected a positive reuse volume.');
    }
    if (!data.reusePurposes?.length) issue(context, 'reusePurposes');
    if (data.qualityStandard == null) issue(context, 'qualityStandard');
    if (data.maxReuseCost == null) issue(context, 'maxReuseCost');
    if (data.pilotReadiness == null) issue(context, 'pilotReadiness');
    checkOther(
      context,
      data.reusePurposes,
      data.reusePurposeOther,
      'reusePurposeOther',
    );
    if (data.pilotReadiness === 'not_ready') {
      checkOther(
        context,
        data.obstacles,
        data.obstaclesOther,
        'obstaclesOther',
      );
    }
  });

const wasteRow = z.strictObject({
  category: requiredText(255),
  amount: measurement,
  handling: z.string().max(500),
});
const ordinaryGroup = z.strictObject({ rows: z.array(wasteRow) });
const equipment = z.strictObject({
  name: requiredText(100),
  ordinaryCount: count,
  hazardousCount: count,
  note: z.string().max(500),
});
const collectionContract = z.enum(['signed', 'not_signed']);

const solidWaste = z.strictObject({
  ordinaryWaste: measurement,
  hazardousWaste: measurement,
  byproductWaste: measurement,
  ordinaryGroups: z.strictObject({
    organic: ordinaryGroup,
    recyclable: ordinaryGroup,
    productionScrap: ordinaryGroup,
    other: ordinaryGroup,
  }),
  hazardousRows: z.array(wasteRow).min(1),
  storageArea: decimal2,
  equipment: z.array(equipment).min(1),
  ordinaryContract: collectionContract,
  ordinaryCollector: z.string().max(300).optional(),
  ordinaryFrequency: z.string().max(255).optional(),
  hazardousContract: collectionContract,
  hazardousCollector: z.string().max(300).optional(),
  hazardousFrequency: z.string().max(255).optional(),
});

const exchangePartner = z.strictObject({
  name: requiredText(300),
  industry: z.string().max(300),
  volume: measurement.nullable(),
  frequency: z.enum(EXCHANGE_FREQUENCY_CODES),
  exchangeType: z.enum(EXCHANGE_TYPE_CODES),
});

const byproductExchange = z
  .strictObject({
    hasExchanged: yesNo,
    exchangePartners: z.array(exchangePartner).optional(),
    demandRows: z
      .array(
        z.strictObject({ material: requiredText(255), purpose: z.string() }),
      )
      .min(1),
    barriers: z.array(exchangeBarrierSchema),
    barrierOther: otherText,
    barrierNotes: z.string().optional(),
    sharePublic: z.boolean(),
    platformFeatures: z.array(networkFeatureSchema),
    platformFeatureOther: otherText,
  })
  .superRefine((data, context) => {
    checkOther(context, data.barriers, data.barrierOther, 'barrierOther');
    checkOther(
      context,
      data.platformFeatures,
      data.platformFeatureOther,
      'platformFeatureOther',
    );
  });

const emissions = z
  .strictObject({
    hasEmission: yesNo,
    emissionSources: z.array(airEmissionSourceSchema).optional(),
    otherSource: otherText,
    totalFlow: measurement.nullish(),
    pollutants: z
      .array(
        z.strictObject({
          parameter: z.string().max(100),
          concentration: measurement.nullable(),
        }),
      )
      .optional(),
    treatmentStatus: z.enum(['has_system', 'direct']).nullish(),
    treatmentTechnology: z.string().max(300).optional(),
    treatmentEfficiency: percentage.nullish(),
    treatmentCost: decimal2.nullish(),
    ghgStatus: z.enum(['done', 'no']).nullish(),
    ghgTotal: measurement.nullish(),
    solutions: z.array(emissionReductionMeasureSchema).optional(),
    otherSolution: otherText,
    reductionPotential: percentage.nullish(),
  })
  .superRefine((data, context) => {
    if (data.hasEmission !== 'yes') return;
    if (!data.pollutants?.length) issue(context, 'pollutants');
    data.pollutants?.forEach(({ parameter }, index) => {
      if (!isNonBlank(parameter))
        issue(context, ['pollutants', index, 'parameter']);
    });
    if (data.treatmentStatus == null) issue(context, 'treatmentStatus');
    if (data.ghgStatus == null) issue(context, 'ghgStatus');
    if (data.treatmentStatus === 'has_system') {
      if (data.treatmentEfficiency == null)
        issue(context, 'treatmentEfficiency');
      if (data.treatmentCost == null) issue(context, 'treatmentCost');
    }
    checkOther(context, data.emissionSources, data.otherSource, 'otherSource');

    const noMeasures = data.solutions?.includes('none');
    if (noMeasures && data.solutions?.some((solution) => solution !== 'none')) {
      issue(
        context,
        'solutions',
        'The none option cannot be combined with other measures.',
      );
    }
    if (!noMeasures && data.reductionPotential == null) {
      issue(context, 'reductionPotential');
    }
    checkOther(context, data.solutions, data.otherSolution, 'otherSolution');
  });

export const reportStepSchemas = {
  'general-production': generalProduction,
  'environment-eco-industrial': environment,
  'wastewater-reuse': wastewater,
  'solid-waste': solidWaste,
  'byproduct-exchange': byproductExchange,
  emissions,
} satisfies Record<ReportStepKey, z.ZodObject>;
