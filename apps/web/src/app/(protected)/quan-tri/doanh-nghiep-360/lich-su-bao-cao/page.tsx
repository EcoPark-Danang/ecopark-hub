import type { Metadata } from 'next';

import { ModulePlaceholder } from '@/features/navigation';

export const metadata: Metadata = { title: 'Lịch sử báo cáo & vi phạm' };

export default function EnterpriseReportHistoryPage() {
  return (
    <ModulePlaceholder
      description="Theo dõi lịch sử báo cáo, xử lý và các vi phạm liên quan của doanh nghiệp."
      sectionLabel="Doanh nghiệp 360"
      title="Lịch sử báo cáo & vi phạm"
    />
  );
}
