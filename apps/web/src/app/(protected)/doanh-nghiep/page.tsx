import { Suspense } from 'react';

import type { Metadata } from 'next';

import {
  BusinessPortalPageContent,
  BusinessPortalPageSkeleton,
} from '@/features/business-portal';

export const metadata: Metadata = {
  title: 'Doanh nghiệp',
};

export default function BusinessPortalPage() {
  return (
    <Suspense fallback={<BusinessPortalPageSkeleton />}>
      <BusinessPortalPageContent />
    </Suspense>
  );
}
