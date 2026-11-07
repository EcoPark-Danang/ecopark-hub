import type { Metadata } from 'next';

import { ModulePlaceholder } from '@/features/navigation';

export const metadata: Metadata = { title: 'Khu công nghiệp' };

export default function IndustrialZonesPage() {
  return (
    <ModulePlaceholder
      description="Theo dõi danh mục và thông tin các khu công nghiệp trong hệ thống."
      sectionLabel="Admin"
      title="Khu công nghiệp"
    />
  );
}
