import { redirect } from 'next/navigation';

import 'server-only';

import { SessionUnavailable } from '@/components/shared/SessionUnavailable';
import { getCurrentUser } from '@/lib/auth/current-user';
import { canAccessPath } from '@/lib/auth/permissions';
import { roleHome } from '@/types/role';

import { getBusinessInformation } from '../api/business-information.server';
import { parseBusinessInformationTab } from '../types';
import { BusinessInformationTabs } from './BusinessInformationTabs';

const BUSINESS_INFORMATION_PATH = '/doanh-nghiep/thong-tin';

type BusinessInformationPageContentProps = {
  searchParams?: Record<string, string | string[] | undefined>;
};

export async function BusinessInformationPageContent({
  searchParams = {},
}: BusinessInformationPageContentProps) {
  const session = await getCurrentUser();

  if (session.status === 'unavailable') {
    return <SessionUnavailable />;
  }

  if (!canAccessPath(session.user.role, BUSINESS_INFORMATION_PATH)) {
    redirect(roleHome(session.user.role));
  }

  const data = await getBusinessInformation(session.accessToken);
  const initialTab = parseBusinessInformationTab(searchParams.tab);

  return <BusinessInformationTabs data={data} initialTab={initialTab} />;
}
