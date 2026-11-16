import type { Route } from 'next';

import 'server-only';

import { SessionUnavailable } from '@/components/shared/SessionUnavailable';
import { getRoleWorkspace } from '@/config/workspaces';
import { getCurrentUser } from '@/lib/auth/current-user';

import { DashboardPlaceholder } from './DashboardPlaceholder';
import { DataEntryWorkspace } from './DataEntryWorkspace';
import { OfficerWorkspace } from './OfficerWorkspace';
import { ViewerWorkspace } from './ViewerWorkspace';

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
    return (
      <OfficerWorkspace
        anomalies={[{ label: 'Xả thải vượt ngưỡng', severity: 'Cao' }]}
        filters={['Khu công nghiệp', 'Kỳ báo cáo', 'Mức độ', 'Trạng thái']}
        createReport={{
          href: '/doanh-nghiep/bao-cao/nop-bao-cao' as Route,
          label: 'Tạo báo cáo doanh nghiệp',
        }}
        overdue={['Công ty TNHH Minh Phát']}
        queue={['Báo cáo Quý III/2026']}
      />
    );
  }

  return <DashboardPlaceholder />;
}
