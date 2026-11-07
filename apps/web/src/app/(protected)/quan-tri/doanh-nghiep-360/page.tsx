import type { Metadata } from 'next';

import { ModulePlaceholder } from '@/features/navigation';

export const metadata: Metadata = { title: 'Thông tin doanh nghiệp' };

export default function Enterprise360Page() {
  return (
    <ModulePlaceholder
      description="Xem bức tranh tổng thể về hồ sơ và hoạt động môi trường của doanh nghiệp."
      sectionLabel="Doanh nghiệp 360"
      title="Thông tin doanh nghiệp"
    />
  );
}
