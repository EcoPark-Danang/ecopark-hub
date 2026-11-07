import type { Metadata } from 'next';

import { ModulePlaceholder } from '@/features/navigation';

export const metadata: Metadata = { title: 'Lịch sử báo cáo' };

export default function BusinessReportHistoryPage() {
  return (
    <ModulePlaceholder
      description="Theo dõi lịch sử nộp và xử lý báo cáo môi trường của doanh nghiệp."
      sectionLabel="Báo cáo"
      title="Lịch sử báo cáo"
    />
  );
}
