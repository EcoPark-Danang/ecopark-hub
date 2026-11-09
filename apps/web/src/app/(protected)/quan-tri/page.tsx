import { Suspense } from 'react';

import type { Metadata } from 'next';

import {
  DashboardPageContent,
  DashboardPageSkeleton,
} from '@/features/dashboard';

export const metadata: Metadata = {
  title: 'Tổng quan',
};

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardPageSkeleton />}>
      <DashboardPageContent />
    </Suspense>
  );
}
