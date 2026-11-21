import type { ReportReviewDetail } from '../types';

/**
 * Sample review data mirroring the Figma design (node 172:789).
 *
 * `GET /api/reports/:reportId` still returns placeholder `sections`, so the
 * review screen renders this view model until the step readers land.
 */
export function createSampleReportReview(reportId: number): ReportReviewDetail {
  return {
    id: reportId,
    code: `BC-2026-Q4-${String(reportId).padStart(4, '0')}`,
    statusLabel: 'Chờ thẩm định',
    periodLabel: 'Đợt định kỳ Q4/2026',
    businessName: 'Công ty Cổ phần Thép Dana-Ý',
    zoneLabel: 'Hòa Khánh, Đà Nẵng',
    submitterLabel: 'Nguyễn Văn An · HSE',
    submittedAt: '2026-11-08T16:40:00+07:00',
    stepUpdatedAt: {
      'general-production': '2026-11-08T16:40:00+07:00',
      'environment-eco-industrial': '2026-11-08T16:40:00+07:00',
      'wastewater-reuse': '2026-11-08T16:40:00+07:00',
      'solid-waste': '2026-11-08T16:40:00+07:00',
      'byproduct-exchange': '2026-11-08T16:40:00+07:00',
      emissions: '2026-11-08T16:40:00+07:00',
    },
    exceedances: [
      {
        id: 'cod',
        label: 'COD (+18%)',
        stepKey: 'wastewater-reuse',
        severity: 'critical',
      },
      {
        id: 'total-nitrogen',
        label: 'T-N (+12%)',
        stepKey: 'wastewater-reuse',
        severity: 'critical',
      },
      {
        id: 'treatment-sludge',
        label: 'Bùn thải HTXL',
        stepKey: 'solid-waste',
        severity: 'warning',
      },
    ],
    stepNotes: {
      'general-production': [
        {
          id: 'note-solar-invoice',
          content:
            'Đề nghị bổ sung hoá đơn điện mặt trời để đối chiếu 12.000 kWh.',
          createdAt: '2026-11-14T09:12:00+07:00',
        },
      ],
    },
    steps: {
      'general-production': {
        business: {
          name: 'Công ty Cổ phần Thép Dana-Ý',
          taxCode: '0400123456',
          zoneName: 'KCN Hòa Khánh, TP. Đà Nẵng',
          address:
            'Đường số 9, KCN Hòa Khánh, P. Hòa Khánh Bắc, Q. Liên Chiểu, TP. Đà Nẵng',
        },
        reporter: {
          name: 'Nguyễn Văn An',
          title: 'Trưởng phòng HSE & Kỹ thuật Môi trường',
          phone: '0905 123 456',
        },
        production: {
          sector: 'Luyện cán thép & Sản phẩm sau thép',
          totalEmployees: 850,
          fullTimeWorkers: 790,
          seasonalWorkers: 45,
          otherWorkers: 15,
          materials: [
            { name: 'Phôi thép SP20', quantity: 28500, unit: 'tấn/tháng' },
            {
              name: 'Hợp kim Silico Mangan',
              quantity: 210,
              unit: 'tấn/tháng',
            },
            { name: 'Oxy hóa lỏng', quantity: 12000, unit: 'm³' },
          ],
          plantCapacity: { quantity: 350000, unit: 'tấn/năm' },
          operatingRatePercent: 88.5,
        },
        resources: {
          gridElectricityKwhPerMonth: 3450200,
          rooftopSolarKwp: 1250,
          cleanWaterM3PerMonth: 18400,
          boilerCapacityTonPerHour: 65,
        },
        fuels: {
          coalTonPerMonth: 0,
          biomassTonPerMonth: 480,
          lpgKgPerMonth: 0,
          oilLitrePerMonth: 12000,
        },
        costs: {
          electricityMillionVndPerMonth: 7450,
          fuelMillionVndPerMonth: 3200,
          byproductRevenueMillionVndPerYear: 1820,
        },
      },
      'environment-eco-industrial': {
        legal: {
          hasEia: true,
          eiaReference: 'QĐ 2145 (2019)',
          hasEnvPermit: true,
          envPermitReference: '112/GPMT (2024)',
          envPermitFile: {
            name: 'Quyết_định_phê_duyệt_GPMT_2024.pdf',
            url: null,
          },
        },
        certifications: {
          hasIso14001: true,
          iso14001Year: 2025,
          iso14001ValidUntil: '2027-12-15T00:00:00+07:00',
          hasCleanProduction: false,
        },
        monitoring: {
          isPeriodic: true,
          frequency: '3m',
          parameters: 'pH, TSS, BOD, COD, Bụi, CO, SO2',
          parametersNote: 'Thực hiện đầy đủ theo đợt Q4',
          connectedToZone: false,
          connectionNote: 'Dùng SCADA nội bộ cơ sở',
        },
        ecoAwareness: {
          knowsEcoIndustrialPark: true,
          leadershipInterest: 'medium',
        },
        readiness: {
          willingToJoin: true,
          reasonNotWilling: null,
          supportNeeds: ['finance', 'technology', 'policy'],
        },
      },
      // Figma node 183:2052.
      'wastewater-reuse': {
        monitoringPeriodLabel: 'Q4/2026',
        wastewater: {
          flowM3PerDay: 280,
          operatingCost: '12,800 VNĐ/m³',
          connectionMode: 'direct_treatment_plant',
        },
        stageAllocations: [
          { stageName: 'Làm mát', percentage: 45 },
          { stageName: 'Tẩy rửa & súc bồn', percentage: 25 },
          { stageName: 'Gia công mạ', percentage: 15 },
          { stageName: 'Sinh hoạt', percentage: 15 },
        ],
        treatment: {
          totalCapacityM3PerDay: 400,
          systems: [
            { name: 'Hệ 1', capacityM3PerDay: 150 },
            { name: 'Hệ 2', capacityM3PerDay: 100 },
            { name: 'Hệ 3', capacityM3PerDay: 100 },
            { name: 'Hệ 4', capacityM3PerDay: 50 },
          ],
        },
        pollutants: [
          {
            parameter: 'pH',
            unit: null,
            influent: 9.2,
            effluent: 7.3,
          },
          {
            parameter: 'TSS',
            unit: 'mg/L',
            influent: 285,
            effluent: 32.5,
          },
          {
            parameter: 'BOD',
            unit: 'mg/L',
            influent: 420,
            effluent: 24,
          },
          {
            parameter: 'COD',
            unit: 'mg/L',
            influent: 710,
            effluent: 168,
          },
          {
            parameter: 'N-NH₄',
            unit: 'mg/L',
            influent: 38.4,
            effluent: 6.5,
          },
          {
            parameter: 'T-N',
            unit: 'mg/L',
            influent: 54,
            effluent: 44,
          },
          {
            parameter: 'T-P',
            unit: 'mg/L',
            influent: 12.5,
            effluent: 3.1,
          },
        ],
        monitoringFiles: [
          {
            id: 901,
            fileName: 'KQ_QuanTrac_Q4_2026.pdf',
            sizeBytes: 3355443,
            url: null,
          },
        ],
        reuse: {
          desiredVolumeM3PerDay: 180,
          purposes: ['floor_cleaning', 'cooling_tower', 'landscaping'],
          purposeOther: null,
          qualityTypes: ['pollutant_parameters'],
          quality: {
            pollutantParameters:
              'TSS ≤ 10 mg/L, BOD₅ ≤ 15 mg/L, COD ≤ 30 mg/L, pH 6.5 – 8.5, không mùi hóa chất (đáp ứng tương đương QCVN 40:2011/BTNMT Cột A)',
            industryStandard: null,
            special: null,
          },
          maxCostVndPerM3: 7500,
          pilotReadiness: 'support_needed',
          barriers: [],
          barrierOther: null,
        },
      },
      'solid-waste': {
        totals: {
          ordinaryTonsPerMonth: 14250,
          hazardousTonsPerMonth: 680,
          otherTonsPerMonth: 2100,
        },
        ordinaryGroups: {
          organic: [
            {
              wasteType: 'Thức ăn thừa căng tin',
              quantityKgPerMonth: 1200,
              treatmentMethod: 'Hợp đồng ủ compost vi sinh',
            },
            {
              wasteType: 'Rác cây xanh lá cây sân vườn',
              quantityKgPerMonth: 650,
              treatmentMethod: 'Thu gom tập kết ủ mùn sinh học',
            },
          ],
          recyclable: [
            {
              wasteType: 'Nhựa PET / HDPE thanh lý',
              quantityKgPerMonth: 2800,
              treatmentMethod: 'Phân loại nguồn, bán phế liệu tái chế',
            },
            {
              wasteType: 'Giấy bìa carton kiện đóng gói',
              quantityKgPerMonth: 1700,
              treatmentMethod: 'Ép kiện, chuyển giao nhà máy bao bì',
            },
          ],
          production_scrap: [
            {
              wasteType: 'Vụn kim loại gia công cơ khí',
              quantityKgPerMonth: 4900,
              treatmentMethod: 'Lưu kho phế liệu, bán cơ sở luyện kim',
            },
            {
              wasteType: 'Vải vụn may mặc, sợi đầu tấm',
              quantityKgPerMonth: 1300,
              treatmentMethod: 'Chuyển giao đơn vị làm bông ép',
            },
          ],
          other: [
            {
              wasteType: 'Bùn thải hệ thống XLNT sinh hoạt',
              quantityKgPerMonth: 1700,
              treatmentMethod: 'Hợp đồng vận chuyển làm phụ gia phân bón',
            },
            {
              wasteType: 'Tro xỉ than lò hơi / vật liệu trơ',
              quantityKgPerMonth: 400,
              treatmentMethod: 'Chuyển giao nhà máy sản xuất gạch không nung',
            },
          ],
        },
        hazardousRecyclables: [
          {
            wasteType: 'Kim loại dính dầu mỡ',
            quantityKgPerMonth: 180,
            treatmentMethod:
              'Thu gom vào thùng phuy chuyên dụng, chuyển giao xử lý',
          },
          {
            wasteType: 'Giẻ lau dính hóa chất / dầu mỡ',
            quantityKgPerMonth: 65,
            treatmentMethod:
              'Lưu giữ trong thùng kín dán nhãn CTNH đạt tiêu chuẩn',
          },
          {
            wasteType: 'Bao bì kim loại, phuy rỗng dính hóa chất',
            quantityKgPerMonth: 120,
            treatmentMethod: 'Súc rửa tuần hoàn tái sử dụng nội bộ',
          },
          {
            wasteType: 'Pin, ắc quy thải chì/axit',
            quantityKgPerMonth: 45,
            treatmentMethod:
              'Khu vực có rãnh chống tràn axit, chuyển giao đơn vị được cấp phép',
          },
        ],
        storage: {
          areaM2: 165,
          equipment: [
            {
              binType: 'Thùng rác 360 lít',
              ordinaryCount: 4,
              hazardousCount: 0,
              note: 'Trạm tập kết có nắp đậy kín',
            },
            {
              binType: 'Thùng rác 240 lít',
              ordinaryCount: 18,
              hazardousCount: 6,
              note: null,
            },
          ],
        },
        collection: {
          ordinary: {
            isCollected: true,
            collectorName: 'Cty CP Môi trường Đô thị Đà Nẵng',
            frequency: '3 lần / tuần',
          },
          hazardous: {
            isCollected: true,
            collectorName:
              'Cty TNHH MTV Môi trường Công nghiệp Xanh Miền Trung',
            frequency: '1 lần / quý',
          },
        },
      },
      // Figma node 185:4216.
      'byproduct-exchange': {
        exchange: {
          hasExchanged: true,
          partners: [
            {
              businessName: 'Công ty TNHH Cơ Khí Hoà Khánh',
              productionType: 'Gia công cơ khí chính xác',
              byproduct: 'Vụn kim loại gia công cơ khí, phôi thép vụn',
              volume: '14.5 tấn/tháng',
              frequency: 'weekly',
              exchangeType: 'commercial',
            },
            {
              businessName: 'Xí nghiệp Bao Bì Carton Hải Vân',
              productionType: 'Sản xuất bao bì carton sóng',
              byproduct: 'Bìa carton, giấy bao gói phế liệu',
              volume: '8.0 tấn/tháng',
              frequency: 'monthly',
              exchangeType: 'free',
            },
          ],
        },
        materialNeeds: [
          {
            materialType: 'Kim loại & phôi vụn (sắt, nhôm, đồng)',
            purpose: 'Đúc phôi thô phục vụ tái luyện phôi cán',
            requirement: null,
          },
          {
            materialType: 'Dăm gỗ & mùn cưa khô',
            purpose: 'Đốt lò hơi tầng sôi thay thế than cám',
            requirement: null,
          },
          {
            materialType: 'Hạt nhựa tái sinh (PP / HDPE)',
            purpose: 'Phối trộn tạo màng film bọc bao gói',
            requirement: null,
          },
          {
            materialType: 'Giấy bìa carton phế liệu',
            purpose: 'Tái nghiền bột giấy làm tấm lót công nghiệp',
            requirement: null,
          },
          {
            materialType: 'Dung môi sạch thu hồi / Rửa khuôn',
            purpose: 'Chưng cất phân đoạn, tẩy rửa thiết bị dập',
            requirement: null,
          },
        ],
        barriers: {
          codes: ['legal', 'quality', 'data'],
          other: null,
          proposal:
            'Kính đề xuất Ban quản lý ban hành quy chế phân loại nội bộ, đơn giản hoá thủ tục vận chuyển phụ phẩm liên nhà máy trong nội bộ KCN Hòa Khánh, có hướng dẫn tiêu chuẩn kỹ thuật rõ ràng để thuận tiện trao đổi.',
        },
        network: {
          sharePublicData: true,
          features: ['matching', 'pricing', 'ghg'],
          featureOther: null,
        },
      },
      emissions: {
        emission: {
          hasEmission: true,
          sources: ['boiler', 'fuel_combustion', 'other'],
          sourceOther: 'Dây chuyền nung phôi và cán thép',
          flowRateNm3PerHour: 32500,
        },
        pollutants: [
          { parameter: 'Bụi tổng (TSP)', concentration: 68.4, standard: 200 },
          {
            parameter: 'Lưu huỳnh đioxit (SO₂)',
            concentration: 142,
            standard: 500,
          },
          {
            parameter: 'Nitơ oxit (NOx tính theo NO₂)',
            concentration: 285.6,
            standard: 850,
          },
          {
            parameter: 'Cacbon monoxit (CO)',
            concentration: 310.2,
            standard: 1000,
          },
          {
            parameter: 'Hợp chất hữu cơ dễ bay hơi (VOC tổng)',
            concentration: 18.5,
            standard: null,
          },
        ],
        treatment: {
          hasSystem: true,
          technology: 'Xyclon lắng bụi + Tháp hấp thụ kiềm ướt',
          efficiencyPercent: 88,
          operatingCostMillionVndPerMonth: 38.5,
        },
        ghg: {
          hasCalculation: true,
          totalTco2e: 4120.5,
        },
        reduction: {
          measures: [
            'energy_saving',
            'heat_reuse',
            'renewable_energy',
            'other',
          ],
          measureOther:
            'Chuyển đổi một phần nhiên liệu lò hơi sang viên nén Biomass mùn cưa',
          potentialPercent: 15.5,
        },
      },
    },
  };
}
