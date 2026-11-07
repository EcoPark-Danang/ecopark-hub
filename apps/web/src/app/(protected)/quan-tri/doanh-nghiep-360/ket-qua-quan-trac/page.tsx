import type { Metadata } from 'next';

import { ModulePlaceholder } from '@/features/navigation';

export const metadata: Metadata = { title: 'Kết quả quan trắc' };

export default function MonitoringResultsPage() {
  return (
    <ModulePlaceholder
      description="Tổng hợp kết quả quan trắc và các chỉ số môi trường theo doanh nghiệp."
      sectionLabel="Doanh nghiệp 360"
      title="Kết quả quan trắc"
    />
  );
}
