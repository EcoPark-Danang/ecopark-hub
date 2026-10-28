import { redirect } from 'next/navigation';

import { Skeleton } from '@/components/ui/skeleton';
import { getSession } from '@/lib/auth/session';

import { getBusinessPortal } from '../api/business-profile.server';
import { BusinessOnboardingForm } from './BusinessOnboardingForm';

export async function BusinessOnboarding() {
  const session = await getSession();
  if (session.status !== 'authenticated') {
    redirect('/dang-nhap');
  }

  const business = await getBusinessPortal(session.accessToken);
  return <BusinessOnboardingForm business={business} />;
}

export function BusinessOnboardingSkeleton() {
  return (
    <div aria-label="Đang tải thông tin doanh nghiệp" className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {Array.from({ length: 8 }, (_, index) => (
          <div
            key={index}
            className={index === 0 || index === 5 ? 'sm:col-span-2' : ''}
          >
            <Skeleton className="mb-2 h-4 w-28" />
            <Skeleton className="h-9 w-full" />
          </div>
        ))}
      </div>
      <Skeleton className="ml-auto h-9 w-full sm:w-44" />
    </div>
  );
}
