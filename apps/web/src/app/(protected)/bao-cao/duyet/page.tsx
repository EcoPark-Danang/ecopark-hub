import type { Metadata } from 'next';

import { ModulePlaceholder } from '@/features/navigation';

export const metadata: Metadata = { title: 'Duyệt báo cáo' };

export default function ReviewReportsPage() {
  return (
    <ModulePlaceholder
      description="Xem và xử lý các báo cáo đang chờ cán bộ quản lý phê duyệt."
      sectionLabel="Báo cáo"
      title="Duyệt báo cáo"
    />
  );
}
