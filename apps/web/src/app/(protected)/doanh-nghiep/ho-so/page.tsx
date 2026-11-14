import { Suspense } from 'react';

import type { Metadata } from 'next';

import { ProfilePageContent } from '@/features/profile';
import { ProfilePageContentSkeleton } from '@/features/profile/components/ProfilePageContentSkeleton';

export const metadata: Metadata = { title: 'Hồ sơ' };

export default function BusinessProfilePage() {
  return (
    <Suspense fallback={<ProfilePageContentSkeleton />}>
      <ProfilePageContent />
    </Suspense>
  );
}
