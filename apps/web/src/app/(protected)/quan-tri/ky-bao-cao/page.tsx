import type { Metadata } from 'next';

import { ModulePlaceholder } from '@/features/navigation';

export const metadata: Metadata = { title: 'Kỳ báo cáo' };

export default function ReportingPeriodsPage() {
  return (
    <ModulePlaceholder
      description="Quản lý các kỳ báo cáo môi trường áp dụng cho doanh nghiệp."
      sectionLabel="Admin"
      title="Kỳ báo cáo"
    />
  );
}
