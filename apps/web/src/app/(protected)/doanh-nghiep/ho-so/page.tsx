import { Suspense } from 'react';

import type { Metadata } from 'next';

import { ProfilePageContent } from '@/features/profile/components/ProfilePageContent';
import { ProfilePageSkeleton } from '@/features/profile/components/ProfilePageSkeleton';

export const metadata: Metadata = { title: 'Hồ sơ' };

export default function BusinessProfilePage() {
  return (
    <Suspense fallback={<ProfilePageSkeleton />}>
      <ProfilePageContent />
    </Suspense>
  );
}
