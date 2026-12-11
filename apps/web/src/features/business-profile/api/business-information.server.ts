import 'server-only';

import { getReportDetail } from '@/features/business-portal/api/report-detail.server';
import { profileResultSchema } from '@/features/profile/schemas';
import { getReportHistory } from '@/features/report-history/api/report-history.server';
import { serverFetchForPage } from '@/lib/api/server';

import type { BusinessInformationData } from '../types';
import {
  buildBusinessInformationData,
  selectReferenceReport,
} from '../utils/business-information.mapper';
import { getBusinessPortal } from './business-profile.server';

export async function getBusinessInformation(
  accessToken: string,
): Promise<BusinessInformationData> {
  const [business, profileResult, history] = await Promise.all([
    getBusinessPortal(accessToken),
    serverFetchForPage('/profile', {
      token: accessToken,
      schema: profileResultSchema,
    }),
    getReportHistory(accessToken, { page: 1, limit: 20 }),
  ]);

  let referenceReport = selectReferenceReport(history.data.items);

  if (
    referenceReport?.status !== 'approved' &&
    history.data.counts.approved > 0
  ) {
    const approvedHistory = await getReportHistory(accessToken, {
      page: 1,
      limit: 1,
      status: 'approved',
    });
    const latestApproved = approvedHistory.data.items[0];
    if (latestApproved) {
      referenceReport = latestApproved;
    }
  }

  const reportDetail = referenceReport
    ? await getReportDetail(accessToken, referenceReport.id)
    : null;

  return buildBusinessInformationData({
    business,
    account: {
      fullName: profileResult.user.fullName,
      email: profileResult.user.email,
      phone: profileResult.user.phone,
      status: profileResult.user.status,
    },
    reportCounts: history.data.counts,
    recentReports: history.data.items,
    referenceReport,
    reportDetail,
  });
}
