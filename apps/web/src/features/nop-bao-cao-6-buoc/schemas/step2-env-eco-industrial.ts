import { z } from 'zod';

export const step2EnvEcoIndustrialSchema = z.object({
  // Thực trạng quản lý môi trường (báo cáo cũ - bước 3)
  environmentalDocument: z.enum(['da_co', 'chua_co']),
  environmentalPermit: z.enum(['da_cap', 'chua_co']),
  permitCode: z.string().trim().optional(),
  iso14001: z.enum(['da_chung_nhan', 'chua_ap_dung']),
  cleanProduction: z.enum(['da_trien_khai', 'chua_tham_gia']),
  regularMonitoring: z.enum(['co', 'chua']),
  monitoringFrequency: z.enum(['3m', '6m', '12m', 'other']),
  automaticConnection: z.enum(['co', 'chua']),

  // Nhận thức & sẵn sàng tham gia mô hình KCN sinh thái (báo cáo cũ - bước 4)
  eipKnowledge: z.enum(['well_known', 'unknown']),
  leadershipInterest: z.enum(['high', 'medium', 'low']),
  readinessJoin: z.enum(['yes', 'no']),
  readinessReason: z.string(),
  supportNeeds: z
    .array(z.enum(['finance', 'technology', 'policy', 'training']))
    .min(1, 'Vui lòng chọn ít nhất một hạng mục hỗ trợ'),
});

export type Step2EnvEcoIndustrialValues = z.infer<
  typeof step2EnvEcoIndustrialSchema
>;
