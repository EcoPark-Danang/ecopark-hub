import type { Route } from 'next';

import 'server-only';

import type { ReportReviewQueueItem } from '@ecopark-hub/api-contract';

import { SessionUnavailable } from '@/components/shared/SessionUnavailable';
import { getRoleWorkspace } from '@/config/workspaces';
import { getReportReviewQueue } from '@/features/report-review/server';
import { ApiError } from '@/lib/api/errors';
import { getCurrentUser } from '@/lib/auth/current-user';

import { DashboardPlaceholder } from './DashboardPlaceholder';
import { DataEntryWorkspace } from './DataEntryWorkspace';
import { OfficerWorkspace } from './OfficerWorkspace';
import { ViewerWorkspace } from './ViewerWorkspace';

const OFFICER_REVIEW_QUEUE_PREVIEW_LIMIT = 3;

export async function DashboardPageContent() {
  const currentUser = await getCurrentUser();

  if (currentUser.status === 'unavailable') {
    return <SessionUnavailable />;
  }

  if (currentUser.user.role === 'data_entry') {
    const workspace = getRoleWorkspace('data_entry');
    const createAction = workspace.primaryAction;
    const lookupAction = workspace.secondaryActions[0];

    if (!createAction || !lookupAction) {
      return <DashboardPlaceholder />;
    }

    return (
      <DataEntryWorkspace
        actions={{
          create: {
            href: createAction.href,
            label: createAction.label,
          },
          lookup: {
            href: lookupAction.href,
            label: lookupAction.label,
          },
          report: {
            href: '/doanh-nghiep/bao-cao/nop-bao-cao' as Route,
            label: 'Tạo báo cáo doanh nghiệp',
          },
        }}
        drafts={[]}
        recentRecords={[]}
        validationIssues={[]}
      />
    );
  }

  if (currentUser.user.role === 'viewer') {
    return (
      <ViewerWorkspace
        filters={['Khu công nghiệp', 'Kỳ báo cáo']}
        metrics={[
          {
            label: 'Doanh nghiệp',
            value: '128',
            description: '4 doanh nghiệp mới trong tháng',
          },
          {
            label: 'Báo cáo đã nộp',
            value: '342',
            description: 'Tăng 12% so với tháng trước',
          },
          {
            label: 'Chờ duyệt',
            value: '27',
            description: 'Đang trong hàng đợi xử lý',
          },
          { label: 'Quá hạn', value: '5', description: 'Đã gửi nhắc nhở' },
        ]}
        results={[]}
      />
    );
  }

  if (currentUser.user.role === 'officer') {
    let reviewQueueItems: ReportReviewQueueItem[] = [];
    let reviewQueueTotal = 0;
    let reviewQueueError: string | null = null;

    try {
      const reviewQueue = await getReportReviewQueue(currentUser.accessToken, {
        page: 1,
        limit: OFFICER_REVIEW_QUEUE_PREVIEW_LIMIT,
      });
      reviewQueueItems = reviewQueue.data.items;
      reviewQueueTotal = reviewQueue.pagination.total;
    } catch (error) {
      if (error instanceof ApiError) {
        reviewQueueError = error.message;
      } else {
        throw error;
      }
    }

    return (
      <OfficerWorkspace
        anomalies={[{ label: 'Xả thải vượt ngưỡng', severity: 'Cao' }]}
        createReport={{
          href: '/doanh-nghiep/bao-cao/nop-bao-cao' as Route,
          label: 'Tạo báo cáo doanh nghiệp',
        }}
        overdue={['Công ty TNHH Minh Phát']}
        reviewQueue={reviewQueueItems}
        reviewQueueError={reviewQueueError}
        reviewQueueTotal={reviewQueueTotal}
      />
    );
  }

  return <DashboardPlaceholder />;
}
