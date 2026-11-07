import type { Metadata } from 'next';

import { ModulePlaceholder } from '@/features/navigation';

export const metadata: Metadata = { title: 'Tra cứu tổng hợp' };

export default function SearchPage() {
  return (
    <ModulePlaceholder
      description="Tra cứu tập trung thông tin doanh nghiệp, chất thải và hồ sơ môi trường."
      sectionLabel="Tổng quan"
      title="Tra cứu tổng hợp"
    />
  );
}
