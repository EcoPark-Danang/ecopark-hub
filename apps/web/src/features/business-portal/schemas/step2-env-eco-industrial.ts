import { z } from 'zod';

export const MONITORING_CUSTOM_MONTHS_MAX = 120;

export const step2EnvEcoIndustrialSchema = z
  .object({
    // Thực trạng quản lý môi trường (báo cáo cũ - bước 3)
    environmentalDocument: z.enum(['da_co', 'chua_co']),
    environmentalPermit: z.enum(['da_cap', 'chua_co']),
    iso14001: z.enum(['da_chung_nhan', 'chua_ap_dung']),
    cleanProduction: z.enum(['da_trien_khai', 'chua_tham_gia']),
    regularMonitoring: z.enum(['co', 'chua']),
    monitoringFrequency: z.enum(['3m', '4m', '6m', '12m', 'other']),
    /** Interval in months; only used when `monitoringFrequency` is `other`. */
    monitoringCustomMonths: z.number().optional(),
    monitoringParameters: z.string().trim().optional(),
    automaticConnection: z.enum(['co', 'chua']),

    // Nhận thức & sẵn sàng tham gia mô hình KCN sinh thái (báo cáo cũ - bước 4)
    eipKnowledge: z.enum(['well_known', 'unknown']),
    leadershipInterest: z.enum(['high', 'medium', 'low']),
    readinessJoin: z.enum(['yes', 'no']),
    readinessReason: z.string(),
    supportNeeds: z.array(z.enum(['finance', 'technology', 'policy'])),
  })
  .superRefine((values, context) => {
    if (
      values.regularMonitoring !== 'co' ||
      values.monitoringFrequency !== 'other'
    ) {
      return;
    }
    const months = values.monitoringCustomMonths;
    if (months === undefined || Number.isNaN(months)) {
      context.addIssue({
        code: 'custom',
        message: 'Vui lòng nhập số tháng',
        path: ['monitoringCustomMonths'],
      });
      return;
    }
    if (
      !Number.isInteger(months) ||
      months < 1 ||
      months > MONITORING_CUSTOM_MONTHS_MAX
    ) {
      context.addIssue({
        code: 'custom',
        message: `Số tháng phải là số nguyên từ 1 đến ${MONITORING_CUSTOM_MONTHS_MAX}`,
        path: ['monitoringCustomMonths'],
      });
    }
  });

export type Step2EnvEcoIndustrialValues = z.infer<
  typeof step2EnvEcoIndustrialSchema
>;
