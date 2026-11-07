import type { Metadata } from 'next';

import { ModulePlaceholder } from '@/features/navigation';

export const metadata: Metadata = { title: 'Danh sách & tìm kiếm' };

export default function RecyclablesListPage() {
  return (
    <ModulePlaceholder
      description="Tra cứu danh mục tái chế và phế phẩm trong khu công nghiệp."
      sectionLabel="Tái chế & Phế phẩm"
      title="Danh sách & tìm kiếm"
    />
  );
}
