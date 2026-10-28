import type { Metadata } from 'next';

import { ProfilePageContent } from '@/features/profile/components/ProfilePageContent';

export const metadata: Metadata = { title: 'Hồ sơ' };

export default function BusinessProfilePage() {
  return <ProfilePageContent />;
}
