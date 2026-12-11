import type { Metadata } from 'next';

import { ModulePlaceholder } from '@/features/navigation';

export const metadata: Metadata = { title: 'Kết quả quan trắc' };

export default function BusinessMonitoringResultsPage() {
  return (
    <ModulePlaceholder
      description="Kết quả quan trắc và xu hướng các thông số môi trường của doanh nghiệp qua các kỳ báo cáo."
      sectionLabel="Doanh nghiệp 360"
      title="Kết quả quan trắc"
    />
  );
}
