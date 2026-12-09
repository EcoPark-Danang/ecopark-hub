import 'server-only';

import { SessionUnavailable } from '@/components/shared/SessionUnavailable';
import { BusinessOnboarding } from '@/features/business-profile';
import { getBusinessPortal } from '@/features/business-profile/api/business-profile.server';
import { getCurrentUser } from '@/lib/auth/current-user';

import { BusinessWorkspace } from './BusinessWorkspace';

export async function BusinessPortalPageContent() {
  const session = await getCurrentUser();

  if (session.status === 'unavailable') {
    return <SessionUnavailable />;
  }

  const business = await getBusinessPortal(session.accessToken);

  if (!business.onboardedAt) {
    return <BusinessOnboarding business={business} />;
  }

  return (
    <BusinessWorkspace
      businessName={business.name}
      draft={{ currentStep: 'general-production', completedSteps: [] }}
      history={[]}
      reportStatus="Chưa nộp"
      reportingCycle={business.reportCycleType?.name ?? 'Kỳ báo cáo hiện tại'}
      zoneName={business.zone.name}
    />
  );
}
