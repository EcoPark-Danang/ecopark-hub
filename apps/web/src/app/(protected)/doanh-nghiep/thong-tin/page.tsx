import { Suspense } from 'react';

import type { Metadata } from 'next';

import {
  BusinessInformationPageContent,
  BusinessInformationPageSkeleton,
} from '@/features/business-profile';

export const metadata: Metadata = { title: 'Thông tin doanh nghiệp' };

type BusinessInformationPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function BusinessInformationPage({
  searchParams,
}: BusinessInformationPageProps) {
  return (
    <Suspense fallback={<BusinessInformationPageSkeleton />}>
      {searchParams.then((resolvedSearchParams) => (
        <BusinessInformationPageContent searchParams={resolvedSearchParams} />
      ))}
    </Suspense>
  );
}
