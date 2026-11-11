import { z } from 'zod';

export const environmentalReportSchema = z.object({
  environmentalDocument: z.enum(['da_co', 'chua_co']),
  environmentalPermit: z.enum(['da_cap', 'chua_co']),
  permitCode: z.string().trim().optional(),
  iso14001: z.enum(['da_chung_nhan', 'chua_ap_dung']),
  cleanProduction: z.enum(['da_trien_khai', 'chua_tham_gia']),
  regularMonitoring: z.enum(['co', 'chua']),
  monitoringFrequency: z.enum(['3m', '6m', '12m', 'other']),
  automaticConnection: z.enum(['co', 'chua']),
});

export type EnvironmentalReportValues = z.infer<
  typeof environmentalReportSchema
>;
