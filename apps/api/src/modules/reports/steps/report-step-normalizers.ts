import type { z } from 'zod';

import type { ReportStepKey } from '@ecopark-hub/api-contract';

import { type Prisma } from '@generated/prisma/client.js';

import { type reportStepSchemas } from './report-step-schemas.js';

type StepPayloads = {
  [Key in ReportStepKey]: z.output<(typeof reportStepSchemas)[Key]>;
};

export type ReportStepNormalizerContext = {
  transaction: Prisma.TransactionClient;
  reportId: number;
};

type StepNormalizer<Key extends ReportStepKey> = (
  context: ReportStepNormalizerContext,
  data: StepPayloads[Key],
) => Promise<void>;

function maybeNumber(value: number | null | undefined): number | null {
  return value ?? null;
}

function optionalText(value: string | undefined): string | null {
  return value?.trim() || null;
}

function withOther(codes: readonly string[], other: string | undefined) {
  return codes.includes('other') && other?.trim()
    ? [...codes.filter((code) => code !== 'other'), `other:${other.trim()}`]
    : codes.filter((code) => code !== 'other');
}

const exchangeTypeOptionValueByCode = {
  commercial: 'Mua bán',
  free: 'Miễn phí',
  freight_support: 'Hỗ trợ vận chuyển',
  offset: 'Bù trừ',
} as const;

async function resolveExchangeTypeId(
  transaction: Prisma.TransactionClient,
  code: keyof typeof exchangeTypeOptionValueByCode,
): Promise<number> {
  const option = await transaction.optionList.findUnique({
    where: {
      optionGroup_value: {
        optionGroup: 'exchange_type',
        value: exchangeTypeOptionValueByCode[code],
      },
    },
    select: { id: true },
  });
  if (!option) {
    throw new Error(`Missing exchange type option for code: ${code}.`);
  }
  return option.id;
}

const step1: StepNormalizer<'general-production'> = async (
  { transaction, reportId },
  data,
) => {
  await transaction.report.update({
    where: { id: reportId },
    data: {
      reporterName: data.contactName,
      reporterTitle: optionalText(data.titleDepartment),
      reporterPhone: data.phone,
      productionInfo: {
        upsert: {
          create: {
            totalEmployees: data.totalEmployees,
            fullTimeWorkers: data.officialEmployees,
            seasonalWorkers: maybeNumber(data.seasonalEmployees),
            otherWorkers: maybeNumber(data.otherEmployees),
            businessSector: data.productionField,
            materialsDescription: data.materials,
            plantCapacity: data.capacityQuantity,
            plantCapacityUnit: data.capacityUnit,
          },
          update: {
            totalEmployees: data.totalEmployees,
            fullTimeWorkers: data.officialEmployees,
            seasonalWorkers: maybeNumber(data.seasonalEmployees),
            otherWorkers: maybeNumber(data.otherEmployees),
            businessSector: data.productionField,
            materialsDescription: data.materials,
            plantCapacity: data.capacityQuantity,
            plantCapacityUnit: data.capacityUnit,
          },
        },
      },
      resourceCost: {
        upsert: {
          create: {
            cleanWaterM3: data.cleanWaterMonthly,
            waterSource: data.cleanWaterSource,
            electricityKwh: data.gridElectricityMonthly,
            renewableEnergyKw: maybeNumber(data.renewableElectricityMonthly),
            boilerCapacityTonPerHour: maybeNumber(data.boilerCapacity),
            energyCostElectricityVnd: data.electricityCostMonthly,
            energyCostFuelVnd: maybeNumber(data.fuelCostMonthly),
            recyclingRevenueVnd: maybeNumber(data.recycledRevenueMonthly),
            environmentalDamageCost: optionalText(data.environmentalDamageCost),
          },
          update: {
            cleanWaterM3: data.cleanWaterMonthly,
            waterSource: data.cleanWaterSource,
            electricityKwh: data.gridElectricityMonthly,
            renewableEnergyKw: maybeNumber(data.renewableElectricityMonthly),
            boilerCapacityTonPerHour: maybeNumber(data.boilerCapacity),
            energyCostElectricityVnd: data.electricityCostMonthly,
            energyCostFuelVnd: maybeNumber(data.fuelCostMonthly),
            recyclingRevenueVnd: maybeNumber(data.recycledRevenueMonthly),
            environmentalDamageCost: optionalText(data.environmentalDamageCost),
          },
        },
      },
    },
  });

  const fuelRows = [
    ['coal', data.coalType, data.coalMonthly, 'tấn/tháng'],
    ['biomass', 'biomass', data.biomassMonthly, 'tấn/tháng'],
    ['lpg', 'lpg', data.lpgMonthly, 'kg/tháng'],
    ['diesel', 'diesel', data.dieselMonthly, 'lít/tháng'],
    ['other', data.otherFuelName, data.otherFuelMonthly, data.otherFuelUnit],
  ] as const;
  await transaction.fuelUsage.deleteMany({ where: { reportId } });
  const rows = fuelRows
    .filter(([, , quantity]) => quantity != null)
    .map(([fuelName, customName, quantity, unit]) => ({
      reportId,
      fuelName:
        customName?.trim() &&
        fuelName !== 'biomass' &&
        fuelName !== 'lpg' &&
        fuelName !== 'diesel'
          ? `${fuelName}:${customName.trim()}`
          : fuelName,
      quantity: quantity ?? null,
      unit: unit?.trim() || null,
    }));
  if (rows.length) await transaction.fuelUsage.createMany({ data: rows });
};

const step2: StepNormalizer<'environment-eco-industrial'> = async (
  { transaction, reportId },
  data,
) => {
  const monitoringIntervalMonths =
    data.regularMonitoring === 'co'
      ? data.monitoringFrequency === 'other'
        ? (data.monitoringCustomMonths ?? null)
        : Number(data.monitoringFrequency?.replace('m', ''))
      : null;
  await transaction.environmentalCompliance.upsert({
    where: { reportId },
    create: {
      reportId,
      hasEia: data.environmentalDocument === 'da_co',
      hasEnvPermit: data.environmentalPermit === 'da_cap',
      hasIso14001: data.iso14001 === 'da_chung_nhan',
      hasCpRecp: data.cleanProduction === 'da_trien_khai',
      hasPeriodicMonitoring: data.regularMonitoring === 'co',
      monitoringIntervalMonths,
      monitoringParameters: optionalText(data.monitoringParameters),
      monitoringConnectedToZone: data.automaticConnection === 'co',
    },
    update: {
      hasEia: data.environmentalDocument === 'da_co',
      hasEnvPermit: data.environmentalPermit === 'da_cap',
      hasIso14001: data.iso14001 === 'da_chung_nhan',
      hasCpRecp: data.cleanProduction === 'da_trien_khai',
      hasPeriodicMonitoring: data.regularMonitoring === 'co',
      monitoringIntervalMonths,
      monitoringParameters: optionalText(data.monitoringParameters),
      monitoringConnectedToZone: data.automaticConnection === 'co',
    },
  });
  await transaction.ecoReadiness.upsert({
    where: { reportId },
    create: {
      reportId,
      hasEcoZoneAwareness: data.eipKnowledge === 'well_known',
      interestLevel: data.leadershipInterest,
      willingToJoin: data.readinessJoin === 'yes',
      reasonNotWilling:
        data.readinessJoin === 'no' ? optionalText(data.readinessReason) : null,
      needsFinancialSupport: data.supportNeeds.includes('finance'),
      needsTechSupport: data.supportNeeds.includes('technology'),
      needsPolicySupport: data.supportNeeds.includes('policy'),
    },
    update: {
      hasEcoZoneAwareness: data.eipKnowledge === 'well_known',
      interestLevel: data.leadershipInterest,
      willingToJoin: data.readinessJoin === 'yes',
      reasonNotWilling:
        data.readinessJoin === 'no' ? optionalText(data.readinessReason) : null,
      needsFinancialSupport: data.supportNeeds.includes('finance'),
      needsTechSupport: data.supportNeeds.includes('technology'),
      needsPolicySupport: data.supportNeeds.includes('policy'),
    },
  });
};

const step3: StepNormalizer<'wastewater-reuse'> = async (
  { transaction, reportId },
  data,
) => {
  await transaction.wastewater.upsert({
    where: { reportId },
    create: {
      reportId,
      flowRate: data.wastewaterFlow,
      wwtpCapacity: data.treatmentCapacity,
      operatingCost: maybeNumber(data.operatingCost),
      connectionStatus: data.dischargeMode,
      hasReuseDemand: data.reuseDemand === 'yes',
    },
    update: {
      flowRate: data.wastewaterFlow,
      wwtpCapacity: data.treatmentCapacity,
      operatingCost: maybeNumber(data.operatingCost),
      connectionStatus: data.dischargeMode,
      hasReuseDemand: data.reuseDemand === 'yes',
    },
  });
  await transaction.wastewaterStageAllocation.deleteMany({
    where: { reportId },
  });
  await transaction.wastewaterTreatmentSystem.deleteMany({
    where: { reportId },
  });
  await transaction.wastewaterParameter.deleteMany({ where: { reportId } });
  const allocations = data.processRows.map((row) => ({
    reportId,
    stageName: row.stage,
    percentage: row.percentage,
  }));
  const systems = data.treatmentSystems.map((row) => ({
    reportId,
    systemName: row.name,
    capacityM3PerDay: row.capacity,
  }));
  const parameters = data.pollutants.map((row) => ({
    reportId,
    parameterName: row.parameter,
    unit: row.unit,
    inputValue: row.influent,
    outputValue: row.effluent,
    note: row.standard,
  }));
  if (allocations.length)
    await transaction.wastewaterStageAllocation.createMany({
      data: allocations,
    });
  if (systems.length)
    await transaction.wastewaterTreatmentSystem.createMany({ data: systems });
  if (parameters.length)
    await transaction.wastewaterParameter.createMany({ data: parameters });
  const reusePurposes =
    data.reuseDemand === 'yes'
      ? withOther(data.reusePurposes ?? [], data.reusePurposeOther)
      : [];
  const barriers =
    data.reuseDemand === 'yes'
      ? withOther(data.obstacles ?? [], data.obstaclesOther)
      : [];
  await transaction.wastewaterReuse.deleteMany({ where: { reportId } });
  if (data.reuseDemand === 'yes') {
    await transaction.wastewaterReuse.create({
      data: {
        reportId,
        desiredReuseVolumeM3PerDay: data.reuseVolume ?? null,
        reusePurpose: reusePurposes,
        reuseQualityType: data.qualityStandard ?? null,
        reuseQualityOtherParams: optionalText(
          data.pollutantQuality || data.industryQuality || data.specialQuality,
        ),
        maxAcceptableCostVndPerM3: data.maxReuseCost ?? null,
        pilotReadiness: data.pilotReadiness ?? null,
        barrierCodes: data.pilotReadiness === 'not_ready' ? barriers : [],
      },
    });
  }
};

const step4: StepNormalizer<'solid-waste'> = async (
  { transaction, reportId },
  data,
) => {
  await transaction.solidWaste.upsert({
    where: { reportId },
    create: {
      reportId,
      ordinaryWasteTons: data.ordinaryWaste,
      hazardousWasteTons: data.hazardousWaste,
      otherWasteTons: data.byproductWaste,
      storageArea: data.storageArea,
    },
    update: {
      ordinaryWasteTons: data.ordinaryWaste,
      hazardousWasteTons: data.hazardousWaste,
      otherWasteTons: data.byproductWaste,
      storageArea: data.storageArea,
    },
  });
  await transaction.solidWasteDetail.deleteMany({ where: { reportId } });
  const detailRows = Object.entries(data.ordinaryGroups).flatMap(
    ([wasteGroup, group]) =>
      group.rows.map((row) => ({
        reportId,
        wasteGroup,
        wasteType: row.category,
        quantityKgPerMonth: row.amount,
        treatmentMethod: row.handling,
      })),
  );
  if (detailRows.length)
    await transaction.solidWasteDetail.createMany({ data: detailRows });
  await transaction.hazardousWasteRecyclable.deleteMany({
    where: { reportId },
  });
  const hazardousRows = data.hazardousRows.map((row) => ({
    reportId,
    wasteType: row.category,
    quantity: row.amount,
    treatmentMethod: row.handling,
  }));
  if (hazardousRows.length)
    await transaction.hazardousWasteRecyclable.createMany({
      data: hazardousRows,
    });
  await transaction.wasteStorageEquipment.deleteMany({ where: { reportId } });
  const equipment = data.equipment.map((row) => ({
    reportId,
    binType: row.name,
    ordinaryBinCount: row.ordinaryCount,
    hazardousBinCount: row.hazardousCount,
    note: row.note,
  }));
  if (equipment.length)
    await transaction.wasteStorageEquipment.createMany({ data: equipment });
  await transaction.wasteCollection.deleteMany({ where: { reportId } });
  await transaction.wasteCollection.createMany({
    data: [
      {
        reportId,
        wasteCategory: 'ordinary',
        isCollected: data.ordinaryContract === 'signed',
        collectorName:
          data.ordinaryContract === 'signed'
            ? optionalText(data.ordinaryCollector)
            : null,
        frequencyPeriod:
          data.ordinaryContract === 'signed'
            ? optionalText(data.ordinaryFrequency)
            : null,
      },
      {
        reportId,
        wasteCategory: 'hazardous',
        isCollected: data.hazardousContract === 'signed',
        collectorName:
          data.hazardousContract === 'signed'
            ? optionalText(data.hazardousCollector)
            : null,
        frequencyPeriod:
          data.hazardousContract === 'signed'
            ? optionalText(data.hazardousFrequency)
            : null,
      },
    ],
  });
};

const step5: StepNormalizer<'byproduct-exchange'> = async (
  { transaction, reportId },
  data,
) => {
  await transaction.solidWaste.upsert({
    where: { reportId },
    create: {
      reportId,
      hasExchangedByproducts: data.hasExchanged === 'yes',
      exchangeBarrierCodes: withOther(data.barriers, data.barrierOther),
      barrierProposal: optionalText(data.barrierNotes),
      networkFeatureCodes: withOther(
        data.platformFeatures,
        data.platformFeatureOther,
      ),
      sharePublicData: data.sharePublic,
    },
    update: {
      hasExchangedByproducts: data.hasExchanged === 'yes',
      exchangeBarrierCodes: withOther(data.barriers, data.barrierOther),
      barrierProposal: optionalText(data.barrierNotes),
      networkFeatureCodes: withOther(
        data.platformFeatures,
        data.platformFeatureOther,
      ),
      sharePublicData: data.sharePublic,
    },
  });
  await transaction.byproductExchange.deleteMany({ where: { reportId } });
  if (data.hasExchanged === 'yes' && data.exchangePartners?.length) {
    const exchangeTypeIds = await Promise.all(
      data.exchangePartners.map((row) =>
        resolveExchangeTypeId(transaction, row.exchangeType),
      ),
    );
    await transaction.byproductExchange.createMany({
      data: data.exchangePartners.map((row, index) => {
        const exchangeTypeId = exchangeTypeIds[index];
        if (exchangeTypeId === undefined) {
          throw new Error('Missing resolved exchange type id.');
        }
        return {
          reportId,
          partnerBusinessName: row.name,
          partnerProductionType: row.industry,
          quantity: row.volume,
          frequency: row.frequency,
          exchangeTypeId,
        };
      }),
    });
  }
  await transaction.secondaryMaterialNeed.deleteMany({ where: { reportId } });
  if (data.demandRows.length) {
    await transaction.secondaryMaterialNeed.createMany({
      data: data.demandRows.map((row) => ({
        reportId,
        byproductType: row.material,
        purpose: row.purpose,
      })),
    });
  }
};

function buildEmissionData(data: StepPayloads['emissions']) {
  const hasEmission = data.hasEmission === 'yes';
  const hasTreatmentSystem =
    hasEmission && data.treatmentStatus === 'has_system';
  const hasGhgCalculation = hasEmission && data.ghgStatus === 'done';
  const hasReductionPotential =
    hasEmission && !data.solutions?.includes('none');

  return {
    hasEmission,
    flowRate: hasEmission ? (data.totalFlow ?? null) : null,
    hasTreatmentSystem: hasEmission ? hasTreatmentSystem : null,
    treatmentTechnology: hasTreatmentSystem
      ? optionalText(data.treatmentTechnology)
      : null,
    treatmentEfficiencyPercent: hasTreatmentSystem
      ? (data.treatmentEfficiency ?? null)
      : null,
    operatingCostMillionVndPerMonth: hasTreatmentSystem
      ? (data.treatmentCost ?? null)
      : null,
    hasGhgCalculation: hasEmission ? hasGhgCalculation : null,
    co2Emission: hasGhgCalculation ? (data.ghgTotal ?? null) : null,
    reductionPotentialPercent: hasReductionPotential
      ? (data.reductionPotential ?? null)
      : null,
    sourceCodes: hasEmission
      ? withOther(data.emissionSources ?? [], data.otherSource)
      : [],
    measureCodes: hasEmission
      ? withOther(data.solutions ?? [], data.otherSolution)
      : [],
  };
}

const step6: StepNormalizer<'emissions'> = async (
  { transaction, reportId },
  data,
) => {
  const emissionData = buildEmissionData(data);
  await transaction.airEmissions.upsert({
    where: { reportId },
    create: {
      reportId,
      ...emissionData,
    },
    update: {
      ...emissionData,
    },
  });
  await transaction.airEmissionParameter.deleteMany({ where: { reportId } });
  if (data.hasEmission === 'yes' && data.pollutants?.length) {
    await transaction.airEmissionParameter.createMany({
      data: data.pollutants.map((row) => ({
        reportId,
        parameterName: row.parameter,
        value: row.concentration,
      })),
    });
  }
};

export const reportStepNormalizers: {
  [Key in ReportStepKey]: StepNormalizer<Key>;
} = {
  'general-production': step1,
  'environment-eco-industrial': step2,
  'wastewater-reuse': step3,
  'solid-waste': step4,
  'byproduct-exchange': step5,
  emissions: step6,
};

export async function normalizeReportStep(
  context: ReportStepNormalizerContext,
  stepKey: ReportStepKey,
  data: unknown,
) {
  const normalizer = reportStepNormalizers[
    stepKey
  ] as StepNormalizer<ReportStepKey>;
  // The service validates complete payloads before entering the repository
  // transaction. Keep the repository boundary opaque to unvalidated input.
  await normalizer(context, data as StepPayloads[ReportStepKey]);
}
