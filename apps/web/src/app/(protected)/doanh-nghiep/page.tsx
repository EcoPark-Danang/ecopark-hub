import type { Metadata } from 'next';

import { PortalPlaceholder } from '@/features/dashboard';

export const metadata: Metadata = {
  title: 'Doanh nghiệp',
};

export default function BusinessPortalPage() {
  return <PortalPlaceholder />;
}
