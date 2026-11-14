import type { Metadata } from 'next';

import { ReportingPeriodsContentPage } from '@/features/reporting-periods';

export const metadata: Metadata = {
  title: 'Quản lý kỳ báo cáo',
  description: 'Thiết lập và quản lý các kỳ báo cáo khảo sát doanh nghiệp.',
};

export default function ReportingPeriodsPage() {
  return <ReportingPeriodsContentPage />;
}
