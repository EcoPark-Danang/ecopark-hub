import type {
  EmissionsSection,
  EnvironmentEcoIndustrialSection,
  GeneralProductionSection,
  ReportHistoryCounts,
  ReportHistoryListItem,
  ReportStatus,
  SolidWasteSection,
  WastewaterReuseSection,
} from '@ecopark-hub/api-contract';

import type { BusinessPortal } from './schemas';

export const BUSINESS_INFORMATION_TABS = [
  'thong-tin-chung',
  'san-xuat',
  'nguoi-nop-bao-cao',
  'nguon-thai',
] as const;

export type BusinessInformationTab = (typeof BUSINESS_INFORMATION_TABS)[number];

export type BusinessInformationAccount = {
  fullName: string;
  email: string;
  phone: string | null;
  status: 'invited' | 'active' | 'disabled';
};

export type BusinessInformationSourceReport = {
  id: number;
  periodName: string;
  status: ReportStatus;
  submittedAt: string | null;
  submissionNumber: number;
};

export type BusinessInformationReporter = {
  contactName: string;
  titleDepartment: string | null;
  phone: string | null;
};

export type BusinessInformationData = {
  business: BusinessPortal;
  account: BusinessInformationAccount;
  reportCounts: ReportHistoryCounts;
  recentReports: ReportHistoryListItem[];
  sourceReport: BusinessInformationSourceReport | null;
  generalProduction: GeneralProductionSection | null;
  environmentCompliance: EnvironmentEcoIndustrialSection | null;
  reporter: BusinessInformationReporter | null;
  wastewater: WastewaterReuseSection | null;
  solidWaste: SolidWasteSection | null;
  emissions: EmissionsSection | null;
};

export function parseBusinessInformationTab(
  value: string | string[] | undefined,
): BusinessInformationTab {
  const candidate = Array.isArray(value) ? value[0] : value;

  if (
    candidate &&
    (BUSINESS_INFORMATION_TABS as readonly string[]).includes(candidate)
  ) {
    return candidate as BusinessInformationTab;
  }

  return 'thong-tin-chung';
}
