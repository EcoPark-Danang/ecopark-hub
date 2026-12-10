import type { Metadata } from 'next';

import { ModulePlaceholder } from '@/features/navigation';

export const metadata: Metadata = { title: 'Gợi ý kết nối' };

export default function BusinessByproductSuggestionsPage() {
  return (
    <ModulePlaceholder
      description="Gợi ý doanh nghiệp phù hợp để trao đổi phế phẩm, cùng các đề xuất từ cán bộ khu công nghiệp."
      sectionLabel="Tái chế & Phế phẩm"
      title="Gợi ý kết nối"
    />
  );
}
