import type { Metadata } from 'next';

import { ModulePlaceholder } from '@/features/navigation';

export const metadata: Metadata = { title: 'Nộp báo cáo' };

export default function BusinessSubmitReportPage() {
  return (
    <ModulePlaceholder
      description="Gửi báo cáo môi trường của doanh nghiệp đến Ban quản lý."
      sectionLabel="Báo cáo"
      title="Nộp báo cáo"
    />
  );
}
