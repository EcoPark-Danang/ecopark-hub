import { redirect } from 'next/navigation';

import { SessionUnavailable } from '@/components/shared/SessionUnavailable';
import { getBusinessPortal } from '@/features/business-profile/api/business-profile.server';
import { getCurrentUser } from '@/lib/auth/current-user';
import { canAccessPath } from '@/lib/auth/permissions';
import { roleHome } from '@/types/role';

import {
  getReportHistory,
  parseReportHistoryQuery,
} from '../api/report-history.server';
import { BusinessReportHistory } from './BusinessReportHistory';

const BUSINESS_REPORT_HISTORY_PATH = '/doanh-nghiep/bao-cao/lich-su';

type BusinessReportHistoryPageContentProps = {
  searchParams: Record<string, string | string[] | undefined>;
};

export async function BusinessReportHistoryPageContent({
  searchParams,
}: BusinessReportHistoryPageContentProps) {
  const session = await getCurrentUser();
  if (session.status === 'unavailable') return <SessionUnavailable />;

  if (!canAccessPath(session.user.role, BUSINESS_REPORT_HISTORY_PATH)) {
    redirect(roleHome(session.user.role));
  }

  const query = parseReportHistoryQuery(searchParams);
  if (!query) redirect(BUSINESS_REPORT_HISTORY_PATH);
  const [business, history] = await Promise.all([
    getBusinessPortal(session.accessToken),
    getReportHistory(session.accessToken, query),
  ]);

  return (
    <BusinessReportHistory
      businessName={business.name}
      businessZoneName={business.zone.name}
      counts={history.data.counts}
      items={history.data.items}
      pagination={history.pagination}
    />
  );
}
