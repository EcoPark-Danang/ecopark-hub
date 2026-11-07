import type { Metadata } from 'next';

import { ModulePlaceholder } from '@/features/navigation';

export const metadata: Metadata = { title: 'Gợi ý cho Doanh nghiệp' };

export default function RecyclingSuggestionsPage() {
  return (
    <ModulePlaceholder
      description="Cung cấp các gợi ý phù hợp cho doanh nghiệp về tái chế và phế phẩm."
      sectionLabel="Tái chế & Phế phẩm"
      title="Gợi ý cho Doanh nghiệp"
    />
  );
}
