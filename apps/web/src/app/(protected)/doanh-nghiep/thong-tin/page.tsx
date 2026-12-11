import type { Metadata } from 'next';

import { ModulePlaceholder } from '@/features/navigation';

export const metadata: Metadata = { title: 'Thông tin doanh nghiệp' };

export default function BusinessInformationPage() {
  return (
    <ModulePlaceholder
      description="Thông tin chung, thông tin sản xuất, người nộp báo cáo và danh sách nguồn thải của doanh nghiệp."
      sectionLabel="Doanh nghiệp 360"
      title="Thông tin doanh nghiệp"
    />
  );
}
