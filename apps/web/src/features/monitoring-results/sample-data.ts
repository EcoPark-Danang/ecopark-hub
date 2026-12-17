import type { MonitoringResultFile } from './types';

/**
 * Illustrative dataset for the monitoring results workspace. There is no
 * monitoring file endpoint in the API contract yet; swap this for a query hook
 * once it lands.
 */
export const SAMPLE_MONITORING_FILES: readonly MonitoringResultFile[] = [
  {
    id: 'mf-wastewater-q3-2026',
    fileName: 'Mau_nuoc_thai_Q3_2026.pdf',
    format: 'pdf',
    category: 'Nước thải',
    periodLabel: 'Quý III/2026',
    sizeBytes: 2_516_582,
    uploadedAt: '2026-10-08T09:12',
    uploadedBy: 'Lê Thu Trang',
  },
  {
    id: 'mf-boiler-emission-q3-2026',
    fileName: 'Khi_thai_lo_hoi_Q3_2026.xlsx',
    format: 'xlsx',
    category: 'Khí thải',
    periodLabel: 'Quý III/2026',
    sizeBytes: 880_640,
    uploadedAt: '2026-10-08T09:20',
    uploadedBy: 'Lê Thu Trang',
  },
  {
    id: 'mf-emission-q2-2026',
    fileName: 'Mau_khi_thai_Q2_2026.pdf',
    format: 'pdf',
    category: 'Khí thải',
    periodLabel: 'Quý II/2026',
    sizeBytes: 1_992_294,
    uploadedAt: '2026-07-05T14:05',
    uploadedBy: 'Nguyễn Văn Hùng',
  },
  {
    id: 'mf-hazardous-waste-2026',
    fileName: 'Chat_thai_nguy_hai_2026.xlsx',
    format: 'xlsx',
    category: 'Chất thải rắn',
    periodLabel: 'Năm 2026',
    sizeBytes: 327_680,
    uploadedAt: '2026-11-12T10:41',
    uploadedBy: 'Lê Thu Trang',
  },
  {
    id: 'mf-monitoring-minutes-q1-2026',
    fileName: 'Bien_ban_quan_trac_Q1_2026.docx',
    format: 'docx',
    category: 'Tổng hợp',
    periodLabel: 'Quý I/2026',
    sizeBytes: 1_153_434,
    uploadedAt: '2026-04-10T08:30',
    uploadedBy: 'Nguyễn Văn Hùng',
  },
];
