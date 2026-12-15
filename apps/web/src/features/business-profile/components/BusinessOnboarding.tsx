import { redirect } from 'next/navigation';

import 'server-only';

import { SessionUnavailable } from '@/components/shared/SessionUnavailable';
import { Skeleton } from '@/components/ui/skeleton';
import { getCurrentUser } from '@/lib/auth/current-user';
import { canAccessPath } from '@/lib/auth/permissions';
import { roleHome } from '@/types/role';

import { getBusinessPortal } from '../api/business-profile.server';
import type { BusinessPortal } from '../schemas';
import { BusinessOnboardingForm } from './BusinessOnboardingForm';

const BUSINESS_PORTAL_PATH = '/doanh-nghiep';

export async function BusinessOnboarding({
  business: providedBusiness,
}: {
  business?: BusinessPortal;
} = {}) {
  let business = providedBusiness;

  if (!business) {
    const session = await getCurrentUser();

    if (session.status === 'unavailable') {
      return <SessionUnavailable />;
    }

    if (!canAccessPath(session.user.role, BUSINESS_PORTAL_PATH)) {
      redirect(roleHome(session.user.role));
    }

    business = await getBusinessPortal(session.accessToken);
  }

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
            <Skeleton className="h-10 w-full" />
          </div>
        ))}
      </div>
      <Skeleton className="ml-auto h-10 w-full sm:w-44" />
    </div>
  );
}
