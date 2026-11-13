import { Suspense } from 'react';

import type { Metadata } from 'next';

import {
  Step0ReportSetupContent,
  Step0ReportSetupSkeleton,
} from '@/features/business-portal';

export const metadata: Metadata = {
  title: 'Khởi tạo báo cáo',
};

export default function BusinessSubmitReportPage() {
  return (
    <Suspense fallback={<Step0ReportSetupSkeleton />}>
      <Step0ReportSetupContent />
    </Suspense>
  );
}
