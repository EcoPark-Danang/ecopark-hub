import type { Metadata } from 'next';

import { ModulePlaceholder } from '@/features/navigation';

export const metadata: Metadata = { title: 'Danh sách báo cáo' };

export default function ReportsListPage() {
  return (
    <ModulePlaceholder
      description="Tra cứu danh sách báo cáo môi trường theo doanh nghiệp và kỳ báo cáo."
      sectionLabel="Báo cáo"
      title="Danh sách báo cáo"
    />
  );
}
