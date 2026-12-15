import type { ReportStepKey } from '@ecopark-hub/api-contract';

import {
  type ByproductExchangeReportValues,
  toStep5Payload,
} from '../schemas/report-step-byproduct-exchange';
import {
  type EmissionsReportValues,
  toEmissionsPayload,
} from '../schemas/report-step-emissions';
import {
  INDUSTRIAL_PARK_OPTIONS,
  type Step1GeneralProductionValues,
  toStep1Payload,
} from '../schemas/step1-general-production';
import {
  type Step2EnvEcoIndustrialValues,
  toStep2Payload,
} from '../schemas/step2-env-eco-industrial';
import {
  type Step3WastewaterReuseValues,
  toStep3RequestData,
} from '../schemas/step3-wastewater-reuse';
import {
  type Step4SolidWasteValues,
  toStep4Payload,
} from '../schemas/step4-solid-waste';

export type RandomSource = () => number;

export type ReportStepValuesMap = {
  'general-production': Step1GeneralProductionValues;
  'environment-eco-industrial': Step2EnvEcoIndustrialValues;
  'wastewater-reuse': Step3WastewaterReuseValues;
  'solid-waste': Step4SolidWasteValues;
  'byproduct-exchange': ByproductExchangeReportValues;
  emissions: EmissionsReportValues;
};

type NonEmptyTuple<T> = readonly [T, ...T[]];

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function randomInt(min: number, max: number, rng: RandomSource): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function randomFloat(
  min: number,
  max: number,
  decimals: number,
  rng: RandomSource,
): number {
  return roundTo(min + rng() * (max - min), decimals);
}

function pickOne<const T extends readonly [unknown, ...unknown[]]>(
  items: T,
  rng: RandomSource,
): T[number] {
  const index = Math.min(items.length - 1, Math.floor(rng() * items.length));
  return items[index] ?? items[0];
}

function pickSubset<T>(
  items: readonly T[],
  minCount: number,
  maxCount: number,
  rng: RandomSource,
): T[] {
  const pool = [...items];
  for (let index = pool.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(rng() * (index + 1));
    const current = pool[index];
    const target = pool[swapIndex];
    if (current !== undefined && target !== undefined) {
      pool[index] = target;
      pool[swapIndex] = current;
    }
  }
  const upper = Math.min(maxCount, pool.length);
  const lower = Math.min(minCount, upper);
  const count = randomInt(lower, upper, rng);
  return pool.slice(0, count);
}

function keepOrFallback(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : fallback;
}

const COMPANY_NAMES: NonEmptyTuple<string> = [
  'Công ty TNHH Sản xuất & Công nghệ Xanh Đà Nẵng',
  'Công ty Cổ phần Cơ khí Chính xác Miền Trung',
  'Công ty TNHH Chế biến Thực phẩm Sạch Hải Vân',
  'Công ty Cổ phần Bao bì Sinh thái Hòa Khánh',
  'Công ty TNHH Vật liệu Xây dựng Xanh Liên Chiểu',
];

const CONTACT_NAMES: NonEmptyTuple<string> = [
  'Nguyễn Minh Tuấn',
  'Trần Thị Thu Hà',
  'Lê Quang Huy',
  'Phạm Ngọc Anh',
  'Võ Hoàng Nam',
];

const DEPARTMENTS: NonEmptyTuple<string> = [
  'Trưởng phòng An toàn - Môi trường (HSE)',
  'Phó Giám đốc Kỹ thuật & Môi trường',
  'Chuyên viên Quản lý Môi trường',
  'Quản đốc Phân xưởng Sản xuất',
];

const PRODUCTION_FIELDS: NonEmptyTuple<string> = [
  'Gia công cơ khí chính xác, linh kiện kết cấu thép và xử lý bề mặt kim loại',
  'Sản xuất bao bì giấy carton tái chế và bao bì sinh học công nghiệp',
  'Chế biến thủy hải sản xuất khẩu và thực phẩm đóng gói',
  'Sản xuất linh kiện điện tử công nghiệp và thiết bị tự động hóa',
  'Sản xuất vật liệu xây dựng không nung và cấu kiện bê tông nhẹ',
];

const CAPACITY_UNITS: NonEmptyTuple<string> = [
  'sản phẩm/tháng',
  'tấn thành phẩm/tháng',
  'bộ linh kiện/tháng',
  'm² sản phẩm/tháng',
];

const WATER_SOURCES: NonEmptyTuple<string> = [
  'Thủy cục KCN Đà Nẵng',
  'Hệ thống cấp nước tập trung KCN Hòa Khánh',
  'Nhà máy nước Cầu Đỏ qua mạng lưới KCN',
];

const COAL_TYPES: NonEmptyTuple<string> = [
  'Than cám 4a',
  'Than cám 5a',
  'Than nhập khẩu nhiệt trị cao',
];

const OTHER_FUELS: NonEmptyTuple<{ name: string; unit: string }> = [
  { name: 'Khí nén CNG', unit: 'Sm³' },
  { name: 'Dầu FO sinh học', unit: 'lít' },
  { name: 'Khí thiên nhiên hóa lỏng LNG', unit: 'kg' },
];

const DAMAGE_NOTES: NonEmptyTuple<string> = [
  'Không phát sinh sự cố hay thiệt hại môi trường trong kỳ báo cáo',
  '0 VND (chưa ghi nhận thiệt hại môi trường)',
  'Khoảng 5.000.000 VND chi phí ứng phó khắc phục sự cố tràn dầu nhỏ',
];

const MONITORING_PARAM_SETS: NonEmptyTuple<string> = [
  'pH, COD, BOD5, TSS, Amoni, Tổng N, Tổng P, Bụi tổng, SO2, NOx, Tiếng ồn',
  'pH, TSS, COD, BOD5, Coliform, Dầu mỡ khoáng, Bụi PM10, CO, SO2, NOx',
  'pH, COD, BOD5, TSS, Tổng N, Tổng P, Bụi tổng, Hơi dung môi hữu cơ, Độ rung',
];

const WASTEWATER_PROCESS_TEMPLATES: NonEmptyTuple<
  readonly [string, string, string]
> = [
  [
    'Rửa nguyên liệu & vệ sinh thiết bị',
    'Làm mát dây chuyền sản xuất',
    'Nước thải sinh hoạt công nhân',
  ],
  [
    'Công đoạn xử lý bề mặt & tẩy rửa',
    'Giải nhiệt lò hơi & tháp làm mát',
    'Vệ sinh nhà xưởng & sinh hoạt',
  ],
  [
    'Chế biến & sơ chế nguyên liệu chính',
    'Vệ sinh dây chuyền cuối ca',
    'Khu vực nhà ăn & sinh hoạt chung',
  ],
];

const TREATMENT_SYSTEM_NAMES: NonEmptyTuple<readonly [string, string]> = [
  ['Cụm xử lý hóa lý - keo tụ tạo bông', 'Cụm xử lý sinh học hiếu khí MBR/AAO'],
  [
    'Bể điều hòa & tuyển nổi DAF',
    'Hệ thống sinh học hiếu khí kết hợp lọc áp lực',
  ],
];

const ORDINARY_COLLECTORS: NonEmptyTuple<string> = [
  'Công ty CP Môi trường Đô thị Đà Nẵng (URENCO)',
  'Công ty TNHH Môi trường Xanh Miền Trung',
  'Công ty CP Dịch vụ Môi trường KCN Hòa Khánh',
];

const HAZARDOUS_COLLECTORS: NonEmptyTuple<string> = [
  'Công ty TNHH MTV Xử lý Chất thải Nguy hại Miền Trung',
  'Công ty CP Môi trường Công nghệ cao Sông Hàn',
  'Công ty TNHH Môi trường & Năng lượng Tái tạo Đà Nẵng',
];

const PARTNER_SAMPLES: NonEmptyTuple<{ name: string; industry: string }> = [
  {
    name: 'Công ty TNHH Tái chế Kim loại Miền Trung',
    industry: 'Luyện kim & tái chế phế liệu thép',
  },
  {
    name: 'Công ty CP Giấy & Bao bì Sinh thái Sông Thu',
    industry: 'Sản xuất giấy công nghiệp tái chế',
  },
  {
    name: 'Công ty TNHH Năng lượng Sinh khối Hải Vân',
    industry: 'Sản xuất viên nén sinh khối & nhiên liệu RDF',
  },
  {
    name: 'Công ty CP Vật liệu Tái chế Liên Chiểu',
    industry: 'Sản xuất hạt nhựa tái sinh công nghiệp',
  },
];

const DEMAND_SAMPLES: NonEmptyTuple<{ material: string; purpose: string }> = [
  {
    material: 'Nhiệt thải từ hệ thống lò hơi / khí thải nóng',
    purpose: 'Sấy nguyên liệu đầu vào và gia nhiệt nước cấp lò hơi',
  },
  {
    material: 'Viên nén gỗ / mùn cưa / phế phẩm sinh khối sạch',
    purpose: 'Bổ sung nhiên liệu đốt lò hơi thay thế một phần than đá',
  },
  {
    material: 'Nước thải sau xử lý đạt QCVN 40 Cột A',
    purpose: 'Cấp bù cho tháp giải nhiệt và vệ sinh sân bãi',
  },
  {
    material: 'Bao bì carton và pallet gỗ còn nguyên vẹn',
    purpose: 'Tái sử dụng đóng gói lưu kho nội bộ',
  },
];

const EMISSION_TECHNOLOGIES: NonEmptyTuple<string> = [
  'Cyclone đa cấp kết hợp lọc bụi túi vải & tháp hấp thụ kiềm',
  'Hệ thống lọc bụi tĩnh điện (ESP) kết hợp hấp phụ than hoạt tính',
  'Tháp rửa khí ướt Scrubber kết hợp buồng lắng bụi trọng lực',
];

export function generateStep1Sample(
  existing?: Partial<Step1GeneralProductionValues>,
  rng: RandomSource = Math.random,
): Step1GeneralProductionValues {
  const park = pickOne(INDUSTRIAL_PARK_OPTIONS, rng);
  const officialEmployees = randomInt(45, 260, rng);
  const seasonalEmployees = randomInt(5, 40, rng);
  const otherEmployees = randomInt(2, 16, rng);
  const totalEmployees = officialEmployees + seasonalEmployees + otherEmployees;
  const gridElectricityMonthly = randomInt(18_000, 185_000, rng);
  const otherFuel = pickOne(OTHER_FUELS, rng);
  const taxSuffix = String(randomInt(100_000, 999_999, rng));
  const existingTaxCode = existing?.taxCode?.trim();
  const validExistingTaxCode =
    existingTaxCode && /^\d{10}(\d{3})?$/.test(existingTaxCode)
      ? existingTaxCode
      : `0401${taxSuffix}`;
  const validExistingPark = INDUSTRIAL_PARK_OPTIONS.some(
    (option) => option.value === existing?.industrialPark,
  )
    ? existing?.industrialPark
    : undefined;

  return {
    businessName: keepOrFallback(
      existing?.businessName,
      pickOne(COMPANY_NAMES, rng),
    ),
    taxCode: validExistingTaxCode,
    industrialPark: validExistingPark ?? park.value,
    address: keepOrFallback(
      existing?.address,
      `Đường số ${randomInt(2, 11, rng)}, ${park.label}, TP. Đà Nẵng`,
    ),
    contactName: pickOne(CONTACT_NAMES, rng),
    titleDepartment: pickOne(DEPARTMENTS, rng),
    phone: `0905${randomInt(100_000, 999_999, rng)}`,
    productionField: pickOne(PRODUCTION_FIELDS, rng),
    totalEmployees,
    officialEmployees,
    seasonalEmployees,
    otherEmployees,
    materials: `Thép cán nóng (${randomInt(120, 420, rng)} tấn/tháng), hạt nhựa nguyên sinh (${randomInt(25, 110, rng)} tấn/tháng), dung môi & hóa chất phụ trợ (${randomInt(3, 18, rng)} tấn/tháng)`,
    capacityQuantity: randomInt(1_500, 32_000, rng),
    capacityUnit: pickOne(CAPACITY_UNITS, rng),
    cleanWaterSource: pickOne(WATER_SOURCES, rng),
    cleanWaterMonthly: randomInt(380, 4_200, rng),
    gridElectricityMonthly,
    renewableElectricityMonthly: randomInt(1_800, 26_000, rng),
    boilerCapacity: randomFloat(1.5, 8.5, 1, rng),
    coalType: pickOne(COAL_TYPES, rng),
    coalMonthly: randomFloat(8, 42, 1, rng),
    biomassMonthly: randomFloat(12, 65, 1, rng),
    lpgMonthly: randomInt(250, 2_200, rng),
    dieselMonthly: randomInt(400, 3_600, rng),
    otherFuelName: otherFuel.name,
    otherFuelMonthly: randomFloat(25, 180, 1, rng),
    otherFuelUnit: otherFuel.unit,
    electricityCostMonthly:
      gridElectricityMonthly * randomInt(1_850, 2_350, rng),
    fuelCostMonthly: randomInt(25, 175, rng) * 1_000_000,
    recycledRevenueMonthly: randomInt(8, 62, rng) * 1_000_000,
    environmentalDamageCost: pickOne(DAMAGE_NOTES, rng),
  };
}

export function generateStep2Sample(
  rng: RandomSource = Math.random,
): Step2EnvEcoIndustrialValues {
  const regularMonitoring = rng() < 0.85 ? 'co' : 'chua';
  const monitoringFrequency = pickOne(
    ['3m', '4m', '6m', '12m', 'other'] as const,
    rng,
  );
  const readinessJoin = rng() < 0.8 ? 'yes' : 'no';

  return {
    environmentalDocument: rng() < 0.9 ? 'da_co' : 'chua_co',
    environmentalPermit: rng() < 0.85 ? 'da_cap' : 'chua_co',
    iso14001: rng() < 0.7 ? 'da_chung_nhan' : 'chua_ap_dung',
    cleanProduction: rng() < 0.75 ? 'da_trien_khai' : 'chua_tham_gia',
    regularMonitoring,
    monitoringFrequency,
    monitoringCustomMonths:
      regularMonitoring === 'co' && monitoringFrequency === 'other'
        ? randomInt(2, 18, rng)
        : undefined,
    monitoringParameters:
      regularMonitoring === 'co' ? pickOne(MONITORING_PARAM_SETS, rng) : '',
    automaticConnection: rng() < 0.6 ? 'co' : 'chua',
    eipKnowledge: rng() < 0.8 ? 'well_known' : 'unknown',
    leadershipInterest: pickOne(['high', 'medium', 'low'] as const, rng),
    readinessJoin,
    readinessReason:
      readinessJoin === 'no'
        ? 'Cần thêm thời gian đánh giá nguồn vốn đầu tư và hướng dẫn thủ tục pháp lý.'
        : '',
    supportNeeds:
      readinessJoin === 'yes'
        ? pickSubset(['finance', 'technology', 'policy'] as const, 1, 3, rng)
        : [],
  };
}

export function generateStep3Sample(
  rng: RandomSource = Math.random,
): Step3WastewaterReuseValues {
  const wastewaterFlow = randomInt(60, 580, rng);
  const [stage1, stage2, stage3] = pickOne(WASTEWATER_PROCESS_TEMPLATES, rng);
  const pct1 = randomInt(35, 52, rng);
  const pct2 = randomInt(24, 38, rng);
  const pct3 = 100 - pct1 - pct2;

  const treatmentCapacity = wastewaterFlow + randomInt(40, 220, rng);
  const [sys1, sys2] = pickOne(TREATMENT_SYSTEM_NAMES, rng);
  const sys1Cap = Math.round(treatmentCapacity * 0.45);
  const sys2Cap = treatmentCapacity - sys1Cap;
  const standardLabel = pickOne(
    ['QCVN 40:2011/BTNMT (Cột A)', 'QCVN 40:2011/BTNMT (Cột B)'] as const,
    rng,
  );

  const reuseDemand = rng() < 0.85 ? 'yes' : 'no';
  const reusePurposes =
    reuseDemand === 'yes'
      ? pickSubset(
          [
            'floor_cleaning',
            'landscaping',
            'cooling_tower',
            'main_production',
            'fire_water',
            'other',
          ] as const,
          2,
          4,
          rng,
        )
      : [];
  const qualityStandard =
    reuseDemand === 'yes'
      ? pickOne(
          ['pollutant_parameters', 'industry_standard', 'special'] as const,
          rng,
        )
      : undefined;
  const pilotReadiness = pickOne(
    ['ready_now', 'support_needed', 'considering', 'not_ready'] as const,
    rng,
  );
  const obstacles =
    reuseDemand === 'yes' && pilotReadiness === 'not_ready'
      ? pickSubset(
          [
            'investment_cost',
            'quality_stability',
            'technology',
            'other',
          ] as const,
          1,
          3,
          rng,
        )
      : [];

  return {
    wastewaterFlow,
    processRows: [
      { stage: stage1, percentage: pct1 },
      { stage: stage2, percentage: pct2 },
      { stage: stage3, percentage: pct3 },
    ],
    treatmentCapacity,
    treatmentSystems: [
      { name: sys1, capacity: sys1Cap },
      { name: sys2, capacity: sys2Cap },
    ],
    pollutants: [
      {
        parameter: 'pH',
        unit: '-',
        influent: randomFloat(6.1, 8.6, 2, rng),
        effluent: randomFloat(6.8, 7.5, 2, rng),
        standard: '6 - 9',
      },
      {
        parameter: 'TSS',
        unit: 'mg/L',
        influent: randomFloat(140, 320, 1, rng),
        effluent: randomFloat(15, 42, 1, rng),
        standard: standardLabel,
      },
      {
        parameter: 'BOD',
        unit: 'mg/L',
        influent: randomFloat(180, 420, 1, rng),
        effluent: randomFloat(14, 28, 1, rng),
        standard: standardLabel,
      },
      {
        parameter: 'COD',
        unit: 'mg/L',
        influent: randomFloat(320, 760, 1, rng),
        effluent: randomFloat(32, 68, 1, rng),
        standard: standardLabel,
      },
      {
        parameter: 'N-NH4',
        unit: 'mg/L',
        influent: randomFloat(18, 48, 1, rng),
        effluent: randomFloat(2.5, 4.8, 2, rng),
        standard: standardLabel,
      },
      {
        parameter: 'T-N',
        unit: 'mg/L',
        influent: randomFloat(35, 75, 1, rng),
        effluent: randomFloat(10, 18, 1, rng),
        standard: standardLabel,
      },
      {
        parameter: 'T-P',
        unit: 'mg/L',
        influent: randomFloat(6, 16, 1, rng),
        effluent: randomFloat(1.8, 3.6, 2, rng),
        standard: standardLabel,
      },
    ],
    operatingCost: `${randomInt(8, 17, rng)}.000 VND/m³`,
    dischargeMode: pickOne(
      ['direct_treatment_plant', 'no_connection', 'receiving_water'] as const,
      rng,
    ),
    reuseDemand,
    reuseVolume:
      reuseDemand === 'yes'
        ? Math.max(
            10,
            Math.round(wastewaterFlow * randomFloat(0.25, 0.55, 2, rng)),
          )
        : undefined,
    reusePurposes,
    reusePurposeOther: reusePurposes.includes('other')
      ? 'Rửa sân bãi và dập bụi khu vực xuất nhập hàng'
      : '',
    qualityStandard,
    pollutantQuality:
      qualityStandard === 'pollutant_parameters'
        ? 'TSS ≤ 10 mg/L, BOD5 ≤ 15 mg/L, COD ≤ 30 mg/L'
        : '',
    industryQuality:
      qualityStandard === 'industry_standard'
        ? 'QCVN 40:2011/BTNMT (Cột A) và tiêu chuẩn nước cấp làm mát tuần hoàn'
        : '',
    specialQuality:
      qualityStandard === 'special'
        ? 'Độ dẫn điện EC ≤ 800 µS/cm, độ cứng tổng ≤ 150 mg/L'
        : '',
    maxReuseCost:
      reuseDemand === 'yes' ? randomInt(4, 12, rng) * 1_000 : undefined,
    pilotReadiness,
    obstacles,
    obstaclesOther: obstacles.includes('other')
      ? 'Hạn chế mặt bằng lắp đặt bể chứa nước tái sử dụng riêng'
      : '',
  };
}

export function generateStep4Sample(
  rng: RandomSource = Math.random,
): Step4SolidWasteValues {
  const organicRows = [
    {
      category: 'Thức ăn thừa nhà ăn ca & phế phẩm hữu cơ',
      amount: randomFloat(0.6, 3.4, 2, rng),
      handling:
        'Phân loại tại nguồn, chuyển giao đơn vị thu gom làm phân compost',
    },
  ];
  const recyclableRows = [
    {
      category: 'Thùng carton, giấy bao bì thải',
      amount: randomFloat(1.2, 6.5, 2, rng),
      handling: 'Ép kiện lưu kho và bán cho đơn vị tái chế giấy',
    },
    {
      category: 'Nhựa PE/PP đóng gói và màng co',
      amount: randomFloat(0.5, 2.8, 2, rng),
      handling: 'Thu gom riêng và chuyển giao cơ sở tái chế hạt nhựa',
    },
  ];
  const productionScrapRows = [
    {
      category: 'Ba via kim loại & phế liệu cắt gọt sản xuất',
      amount: randomFloat(1.5, 8.2, 2, rng),
      handling: 'Tập kết theo lô và bán tái chế định kỳ',
    },
  ];
  const otherRows = [
    {
      category: 'Chất thải sinh hoạt thông thường không tái chế',
      amount: randomFloat(0.8, 3.5, 2, rng),
      handling: 'Bàn giao đơn vị môi trường đô thị xử lý theo quy định',
    },
  ];

  const hazardousRows = [
    {
      category: 'Giẻ lau, găng tay dính dầu mỡ & hóa chất',
      amount: randomFloat(0.15, 0.95, 2, rng),
      handling:
        'Lưu giữ thùng chuyên dụng, chuyển giao đơn vị có giấy phép xử lý CTNH',
    },
    {
      category: 'Bao bì hóa chất thải & dầu nhớt thải công nghiệp',
      amount: randomFloat(0.2, 1.4, 2, rng),
      handling: 'Lưu kho CTNH có đê bao chống tràn, bàn giao kèm chứng từ CTNH',
    },
  ];

  const ordinaryWaste = roundTo(
    [
      ...organicRows,
      ...recyclableRows,
      ...productionScrapRows,
      ...otherRows,
    ].reduce((sum, row) => sum + row.amount, 0),
    2,
  );
  const hazardousWaste = roundTo(
    hazardousRows.reduce((sum, row) => sum + row.amount, 0),
    2,
  );
  const ordinaryContract = rng() < 0.9 ? 'signed' : 'not_signed';
  const hazardousContract = rng() < 0.9 ? 'signed' : 'not_signed';

  return {
    ordinaryWaste,
    hazardousWaste,
    byproductWaste: randomFloat(1.2, 12.5, 2, rng),
    ordinaryGroups: {
      organic: { rows: organicRows },
      recyclable: { rows: recyclableRows },
      productionScrap: { rows: productionScrapRows },
      other: { rows: otherRows },
    },
    hazardousRows,
    storageArea: randomInt(45, 260, rng),
    equipment: [
      {
        name: 'Thùng composite 240L có nắp đậy & phân màu',
        ordinaryCount: randomInt(6, 20, rng),
        hazardousCount: randomInt(3, 10, rng),
        note: 'Bố trí tại các phân xưởng và khu vực kho lưu giữ',
      },
      {
        name: 'Pallet nhựa chống tràn & biển cảnh báo phân loại',
        ordinaryCount: randomInt(2, 8, rng),
        hazardousCount: randomInt(2, 6, rng),
        note: 'Đạt yêu cầu nền chống thấm theo Thông tư 02/2022/TT-BTNMT',
      },
    ],
    ordinaryContract,
    ordinaryCollector:
      ordinaryContract === 'signed' ? pickOne(ORDINARY_COLLECTORS, rng) : '',
    ordinaryFrequency:
      ordinaryContract === 'signed'
        ? pickOne(['Hàng ngày', '3 lần / tuần', '2 lần / tuần'] as const, rng)
        : '',
    hazardousContract,
    hazardousCollector:
      hazardousContract === 'signed' ? pickOne(HAZARDOUS_COLLECTORS, rng) : '',
    hazardousFrequency:
      hazardousContract === 'signed'
        ? pickOne(
            ['1 lần / quý', '2 tháng / lần', '1 lần / tháng'] as const,
            rng,
          )
        : '',
  };
}

export function generateStep5Sample(
  rng: RandomSource = Math.random,
): ByproductExchangeReportValues {
  const hasExchanged = rng() < 0.85 ? 'yes' : 'no';
  const partners =
    hasExchanged === 'yes'
      ? pickSubset(PARTNER_SAMPLES, 1, 2, rng).map((partner) => ({
          name: partner.name,
          industry: partner.industry,
          volume: randomFloat(2.5, 28.5, 2, rng),
          frequency: pickOne(
            ['weekly', 'monthly', 'per_batch', 'irregular'] as const,
            rng,
          ),
          exchangeType: pickOne(['commercial', 'free', 'other'] as const, rng),
        }))
      : [];

  const barriers = pickSubset(
    ['legal', 'quality', 'logistics', 'data', 'other'] as const,
    1,
    3,
    rng,
  );
  const platformFeatures = pickSubset(
    ['matching', 'pricing', 'ghg', 'manifest', 'other'] as const,
    2,
    4,
    rng,
  );

  return {
    hasExchanged,
    exchangePartners: partners,
    demandRows: pickSubset(DEMAND_SAMPLES, 1, 2, rng),
    barriers,
    barrierOther: barriers.includes('other')
      ? 'Chưa có hướng dẫn chuẩn hóa phân loại phụ phẩm tái sử dụng liên doanh nghiệp'
      : '',
    barrierNotes:
      'Đề xuất Ban quản lý KCN hỗ trợ kết nối cung - cầu định kỳ và hướng dẫn thủ tục pháp lý cho giao dịch phụ phẩm nội khu.',
    sharePublic: rng() < 0.85,
    platformFeatures,
    platformFeatureOther: platformFeatures.includes('other')
      ? 'Hỗ trợ xuất biên bản bàn giao phụ phẩm điện tử theo kỳ'
      : '',
  };
}

export function generateStep6Sample(
  rng: RandomSource = Math.random,
): EmissionsReportValues {
  const emissionSources = pickSubset(
    ['boiler', 'fuel_combustion', 'coating', 'chemical', 'other'] as const,
    2,
    4,
    rng,
  );
  const treatmentStatus = rng() < 0.85 ? 'has_system' : 'direct';
  const ghgStatus = rng() < 0.8 ? 'done' : 'no';
  const solutions = pickSubset(
    [
      'energy_saving',
      'heat_reuse',
      'renewable_energy',
      'gas_recovery',
      'other',
    ] as const,
    2,
    3,
    rng,
  );

  return {
    hasEmission: 'yes',
    emissionSources,
    otherSource: emissionSources.includes('other')
      ? 'Hệ thống hút bụi công đoạn cắt mài và đóng gói'
      : '',
    totalFlow: randomInt(4_500, 32_000, rng),
    pollutants: [
      {
        parameter: 'Bụi tổng (TSP)',
        concentration: randomFloat(18, 95, 2, rng),
      },
      {
        parameter: 'SO₂',
        concentration: randomFloat(25, 160, 2, rng),
      },
      {
        parameter: 'NOx',
        concentration: randomFloat(40, 210, 2, rng),
      },
      {
        parameter: 'CO',
        concentration: randomFloat(35, 185, 2, rng),
      },
    ],
    treatmentStatus,
    treatmentTechnology:
      treatmentStatus === 'has_system'
        ? pickOne(EMISSION_TECHNOLOGIES, rng)
        : '',
    treatmentEfficiency:
      treatmentStatus === 'has_system'
        ? randomFloat(82, 97, 1, rng)
        : undefined,
    treatmentCost:
      treatmentStatus === 'has_system'
        ? randomFloat(12.5, 65.5, 2, rng)
        : undefined,
    ghgStatus,
    ghgTotal:
      ghgStatus === 'done' ? randomFloat(180, 2_450, 2, rng) : undefined,
    solutions,
    otherSolution: solutions.includes('other')
      ? 'Chuyển đổi xe nâng dầu sang xe nâng điện tại kho thành phẩm'
      : '',
    reductionPotential: randomFloat(8.5, 32.5, 2, rng),
  };
}

export function generateStepSampleValues<K extends ReportStepKey>(
  stepKey: K,
  options?: {
    existingStep1?: Partial<Step1GeneralProductionValues>;
    rng?: RandomSource;
  },
): ReportStepValuesMap[K] {
  const rng = options?.rng ?? Math.random;
  switch (stepKey) {
    case 'general-production':
      return generateStep1Sample(
        options?.existingStep1,
        rng,
      ) as ReportStepValuesMap[K];
    case 'environment-eco-industrial':
      return generateStep2Sample(rng) as ReportStepValuesMap[K];
    case 'wastewater-reuse':
      return generateStep3Sample(rng) as ReportStepValuesMap[K];
    case 'solid-waste':
      return generateStep4Sample(rng) as ReportStepValuesMap[K];
    case 'byproduct-exchange':
      return generateStep5Sample(rng) as ReportStepValuesMap[K];
    case 'emissions':
      return generateStep6Sample(rng) as ReportStepValuesMap[K];
  }
}

export function generateStepSamplePayload(
  stepKey: ReportStepKey,
  options?: {
    existingStep1?: Partial<Step1GeneralProductionValues>;
    rng?: RandomSource;
  },
): Record<string, unknown> {
  const rng = options?.rng ?? Math.random;
  switch (stepKey) {
    case 'general-production':
      return toStep1Payload(generateStep1Sample(options?.existingStep1, rng));
    case 'environment-eco-industrial':
      return toStep2Payload(generateStep2Sample(rng));
    case 'wastewater-reuse':
      return toStep3RequestData(generateStep3Sample(rng));
    case 'solid-waste':
      return toStep4Payload(generateStep4Sample(rng));
    case 'byproduct-exchange':
      return toStep5Payload(generateStep5Sample(rng));
    case 'emissions':
      return toEmissionsPayload(generateStep6Sample(rng));
  }
}
