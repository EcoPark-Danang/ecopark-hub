import { Suspense } from 'react';

import type { Metadata } from 'next';

import { BusinessManagementPageContent } from '@/features/businesses';
import { BusinessManagementPageContentSkeleton } from '@/features/businesses/components/BusinessManagementPageContentSkeleton';

export const metadata: Metadata = {
  title: 'Quản lý Doanh nghiệp',
  description: 'Danh sách và trạng thái kích hoạt tài khoản các doanh nghiệp',
};

export default function BusinessManagementPage() {
  return (
    <Suspense fallback={<BusinessManagementPageContentSkeleton />}>
      <BusinessManagementPageContent />
    </Suspense>
  );
}
