import type { Metadata } from 'next';

import { SessionUnavailable } from '@/components/shared/SessionUnavailable';
import { BusinessWorkspace } from '@/features/business-portal';
import { BusinessOnboarding } from '@/features/business-profile';
import { getBusinessPortal } from '@/features/business-profile/api/business-profile.server';
import { getCurrentUser } from '@/lib/auth/current-user';

export const metadata: Metadata = {
  title: 'Doanh nghiệp',
};

export default async function BusinessPortalPage() {
  const session = await getCurrentUser();

  if (session.status === 'unavailable') {
    return <SessionUnavailable />;
  }

  const business = await getBusinessPortal(session.accessToken);

  if (!business.onboardedAt) {
    return <BusinessOnboarding />;
  }

  return (
    <BusinessWorkspace
      draft={{ currentStep: 'general', completedSteps: [] }}
      history={[]}
      reportStatus="Chưa nộp"
      reportingCycle={business.reportCycleType?.name ?? 'Kỳ báo cáo hiện tại'}
    />
  );
}
