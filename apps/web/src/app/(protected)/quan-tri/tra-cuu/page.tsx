import type { Metadata } from 'next';

import { BusinessSearch } from '@/features/business-search';

export const metadata: Metadata = { title: 'Tìm kiếm doanh nghiệp' };

export default function SearchPage() {
  return <BusinessSearch />;
}
