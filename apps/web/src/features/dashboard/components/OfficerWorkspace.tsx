import type { ReactNode } from 'react';

import type { Route } from 'next';
import Link from 'next/link';

import { AlertTriangle, FileText } from 'lucide-react';

import type { ReportReviewQueueItem } from '@ecopark-hub/api-contract';

import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { PriorityReviewQueueCard } from './PriorityReviewQueueCard';
import { WorkspaceKpiGrid } from './WorkspaceKpiGrid';
import { WorkspaceSection } from './WorkspaceSection';

export type OfficerWorkspaceProps = {
  createReport: { label: ReactNode; href: Route };
  reviewQueue: readonly ReportReviewQueueItem[];
  reviewQueueTotal: number;
  reviewQueueError?: string | null | undefined;
  overdue: string[];
  anomalies: { label: string; severity: 'Cao' | 'Trung bình' | 'Thấp' }[];
};

export function OfficerWorkspace({
  reviewQueue,
  reviewQueueTotal,
  reviewQueueError,
  overdue,
  anomalies,
  createReport,
}: OfficerWorkspaceProps) {
  return (
    <div>
      <PageHeader
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">Cán bộ quản lý</Badge>
            <Button asChild size="sm" variant="outline">
              <Link href={createReport.href}>
                <FileText aria-hidden="true" className="size-4" />
                {createReport.label}
              </Link>
            </Button>
          </div>
        }
        description="Tập trung vào báo cáo cần duyệt và các tín hiệu bất thường cần kiểm tra."
        title="Công việc cần xử lý"
      />

      <WorkspaceKpiGrid
        items={[
          {
            label: 'Chờ duyệt',
            value: reviewQueueError ? '—' : String(reviewQueueTotal),
            status: 'Cần xử lý',
          },
          {
            label: 'Quá hạn',
            value: String(overdue.length),
            status: 'Ưu tiên',
          },
          {
            label: 'Tín hiệu bất thường',
            value: String(anomalies.length),
            status: 'Rà soát',
          },
        ]}
      />

      <PriorityReviewQueueCard
        className="mt-6"
        errorMessage={reviewQueueError}
        items={reviewQueue}
        total={reviewQueueTotal}
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <WorkspaceSection
          description="Hồ sơ hoặc báo cáo đã vượt thời hạn xử lý."
          title="Quá hạn"
        >
          {overdue.length ? (
            <ul className="space-y-2 text-sm">
              {overdue.map((item) => (
                <li className="rounded-md border p-3" key={item}>
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              description="Không có hồ sơ quá hạn."
              title="Không có dữ liệu"
            />
          )}
        </WorkspaceSection>
        <WorkspaceSection
          description="Các chỉ dấu cần mở hồ sơ để kiểm tra nguyên nhân."
          title="Tín hiệu bất thường"
        >
          {anomalies.length ? (
            <ul className="space-y-2 text-sm">
              {anomalies.map((item) => (
                <li
                  className="flex items-start gap-2 rounded-md border p-3"
                  key={item.label}
                >
                  <AlertTriangle
                    aria-hidden="true"
                    className="mt-0.5 size-4 text-destructive"
                  />
                  <span className="flex-1">{item.label}</span>
                  <Badge
                    variant={
                      item.severity === 'Cao' ? 'destructive' : 'outline'
                    }
                  >
                    Mức độ: {item.severity}
                  </Badge>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              description="Chưa phát hiện chỉ dấu bất thường."
              title="Không có cảnh báo"
            />
          )}
        </WorkspaceSection>
      </div>
    </div>
  );
}
