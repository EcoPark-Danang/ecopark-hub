import { describe, expect, it, vi } from 'vitest';

import { reportStepNormalizers } from './report-step-normalizers.js';

describe('report step normalizers', () => {
  it('keeps Step 1 materials lossless and writes capacity as value plus unit', async () => {
    const transaction = {
      report: { update: vi.fn().mockResolvedValue({}) },
      fuelUsage: {
        deleteMany: vi.fn().mockResolvedValue({}),
        createMany: vi.fn().mockResolvedValue({}),
      },
    };

    await reportStepNormalizers['general-production'](
      { transaction: transaction as never, reportId: 303 },
      {
        contactName: 'Nguyen Van A',
        phone: '0900000000',
        productionField: 'Metal production',
        totalEmployees: 100,
        officialEmployees: 75,
        materials: 'Thép cán nóng (350 tấn/tháng)\n+ phụ gia',
        capacityQuantity: 350,
        capacityUnit: 'tấn/tháng',
        cleanWaterSource: 'Utility',
        cleanWaterMonthly: 500,
        gridElectricityMonthly: 1000,
        electricityCostMonthly: 0,
      },
    );

    expect(transaction.report.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 303 },
        data: expect.objectContaining({
          productionInfo: {
            upsert: expect.objectContaining({
              create: expect.objectContaining({
                materialsDescription:
                  'Thép cán nóng (350 tấn/tháng)\n+ phụ gia',
                plantCapacity: 350,
                plantCapacityUnit: 'tấn/tháng',
              }),
            }),
          },
        }),
      }),
    );
    expect(transaction.fuelUsage.deleteMany).toHaveBeenCalledWith({
      where: { reportId: 303 },
    });
  });

  it('writes Step 3 pilot readiness to its column', async () => {
    const model = () => ({
      upsert: vi.fn(),
      deleteMany: vi.fn(),
      createMany: vi.fn(),
      create: vi.fn(),
    });
    const transaction = {
      wastewater: model(),
      wastewaterStageAllocation: model(),
      wastewaterTreatmentSystem: model(),
      wastewaterParameter: model(),
      wastewaterReuse: model(),
    };

    await reportStepNormalizers['wastewater-reuse'](
      { transaction: transaction as never, reportId: 303 },
      {
        wastewaterFlow: 120,
        processRows: [],
        treatmentCapacity: 150,
        treatmentSystems: [],
        pollutants: [],
        dischargeMode: 'direct_treatment_plant',
        reuseDemand: 'yes',
        pilotReadiness: 'ready_now',
      },
    );

    expect(transaction.wastewaterReuse.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ pilotReadinessLevel: 'ready_now' }),
    });
  });

  it('clears Step 6 conditional values when emissions are not applicable', async () => {
    const transaction = {
      airEmissions: { upsert: vi.fn().mockResolvedValue({}) },
      airEmissionParameter: {
        deleteMany: vi.fn().mockResolvedValue({}),
        createMany: vi.fn().mockResolvedValue({}),
      },
    };

    await reportStepNormalizers.emissions(
      { transaction: transaction as never, reportId: 303 },
      { hasEmission: 'no' },
    );

    expect(transaction.airEmissions.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          hasEmission: false,
          flowRate: null,
          hasTreatmentSystem: null,
          treatmentTechnology: null,
          treatmentEfficiencyPercent: null,
          operatingCostMillionVndPerMonth: null,
          hasGhgCalculation: null,
          co2Emission: null,
          reductionPotentialPercent: null,
          sourceCodes: [],
          measureCodes: [],
        }),
        update: expect.objectContaining({
          hasEmission: false,
          flowRate: null,
          hasTreatmentSystem: null,
          treatmentTechnology: null,
          treatmentEfficiencyPercent: null,
          operatingCostMillionVndPerMonth: null,
          hasGhgCalculation: null,
          co2Emission: null,
          reductionPotentialPercent: null,
          sourceCodes: [],
          measureCodes: [],
        }),
      }),
    );
    expect(transaction.airEmissionParameter.deleteMany).toHaveBeenCalledWith({
      where: { reportId: 303 },
    });
    expect(transaction.airEmissionParameter.createMany).not.toHaveBeenCalled();
  });

  it('clears treatment, GHG, and reduction values when their conditions no longer apply', async () => {
    const transaction = {
      airEmissions: { upsert: vi.fn().mockResolvedValue({}) },
      airEmissionParameter: {
        deleteMany: vi.fn().mockResolvedValue({}),
        createMany: vi.fn().mockResolvedValue({}),
      },
    };

    await reportStepNormalizers.emissions(
      { transaction: transaction as never, reportId: 303 },
      {
        hasEmission: 'yes',
        pollutants: [{ parameter: 'Dust', concentration: 1 }],
        treatmentStatus: 'direct',
        treatmentTechnology: 'Old technology',
        treatmentEfficiency: 95,
        treatmentCost: 20,
        ghgStatus: 'no',
        ghgTotal: 100,
        solutions: ['none'],
        reductionPotential: 40,
      },
    );

    expect(transaction.airEmissions.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          hasEmission: true,
          hasTreatmentSystem: false,
          treatmentTechnology: null,
          treatmentEfficiencyPercent: null,
          operatingCostMillionVndPerMonth: null,
          hasGhgCalculation: false,
          co2Emission: null,
          measureCodes: ['none'],
          reductionPotentialPercent: null,
        }),
        update: expect.objectContaining({
          hasEmission: true,
          hasTreatmentSystem: false,
          treatmentTechnology: null,
          treatmentEfficiencyPercent: null,
          operatingCostMillionVndPerMonth: null,
          hasGhgCalculation: false,
          co2Emission: null,
          measureCodes: ['none'],
          reductionPotentialPercent: null,
        }),
      }),
    );
  });

  it('persists the exchange type option id for every Step 5 partner', async () => {
    const transaction = {
      optionList: {
        findUnique: vi
          .fn()
          .mockResolvedValueOnce({ id: 11 })
          .mockResolvedValueOnce({ id: 12 }),
      },
      solidWaste: { upsert: vi.fn().mockResolvedValue({}) },
      byproductExchange: {
        deleteMany: vi.fn().mockResolvedValue({}),
        createMany: vi.fn().mockResolvedValue({}),
      },
      secondaryMaterialNeed: {
        deleteMany: vi.fn().mockResolvedValue({}),
        createMany: vi.fn().mockResolvedValue({}),
      },
    };

    await reportStepNormalizers['byproduct-exchange'](
      { transaction: transaction as never, reportId: 303 },
      {
        hasExchanged: 'yes',
        exchangePartners: [
          {
            name: 'Business A',
            industry: 'Steel',
            volume: 10,
            frequency: 'monthly',
            exchangeType: 'commercial',
          },
          {
            name: 'Business B',
            industry: 'Plastic',
            volume: 5,
            frequency: 'monthly',
            exchangeType: 'other',
          },
        ],
        demandRows: [{ material: 'Scrap', purpose: 'Production' }],
        barriers: [],
        sharePublic: true,
        platformFeatures: [],
      },
    );

    expect(transaction.byproductExchange.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({ exchangeTypeId: 11 }),
        expect.objectContaining({ exchangeTypeId: 12 }),
      ],
    });
    expect(transaction.optionList.findUnique).toHaveBeenNthCalledWith(1, {
      where: {
        optionGroup_value: {
          optionGroup: 'exchange_type',
          value: 'Mua bán',
        },
      },
      select: { id: true },
    });
    expect(transaction.optionList.findUnique).toHaveBeenNthCalledWith(2, {
      where: {
        optionGroup_value: {
          optionGroup: 'exchange_type',
          value: 'Khác',
        },
      },
      select: { id: true },
    });
  });
});
