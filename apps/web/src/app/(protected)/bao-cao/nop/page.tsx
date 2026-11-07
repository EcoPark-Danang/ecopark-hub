import type { Metadata } from 'next';

import { ModulePlaceholder } from '@/features/navigation';

export const metadata: Metadata = { title: 'Nộp báo cáo' };

export default function SubmitReportPage() {
  return (
    <ModulePlaceholder
      description="Tiếp nhận và theo dõi quy trình nộp báo cáo môi trường."
      sectionLabel="Báo cáo"
      title="Nộp báo cáo"
    />
  );
}
