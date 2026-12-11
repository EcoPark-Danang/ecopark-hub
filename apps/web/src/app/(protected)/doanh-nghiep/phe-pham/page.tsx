import type { Metadata } from 'next';

import { ModulePlaceholder } from '@/features/navigation';

export const metadata: Metadata = { title: 'Sàn cung – cầu phế phẩm' };

export default function BusinessByproductMarketPage() {
  return (
    <ModulePlaceholder
      description="Tra cứu phế phẩm và nhu cầu nguyên liệu thứ cấp mà các doanh nghiệp trong khu công nghiệp đồng ý chia sẻ."
      sectionLabel="Tái chế & Phế phẩm"
      title="Sàn cung – cầu phế phẩm"
    />
  );
}
