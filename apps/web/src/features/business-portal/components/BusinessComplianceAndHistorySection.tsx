import type { Route } from 'next';
import Link from 'next/link';

import { AlertTriangle, ArrowRight, Clock, FileClock } from 'lucide-react';

import { EmptyState } from '@/components/shared/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

import type {
  ComplianceItem,
  RecentReportSummary,
} from '../data/sample-business-overview';

const REPORT_STATUS_META = {
  approved: {
    label: 'Đã duyệt',
    variant: 'secondary' as const,
  },
  under_review: {
    label: 'Chờ duyệt',
    variant: 'outline' as const,
  },
  rejected: {
    label: 'Cần bổ sung',
    variant: 'destructive' as const,
  },
};

type BusinessComplianceAndHistorySectionProps = {
  complianceItems: readonly ComplianceItem[];
  recentReports: readonly RecentReportSummary[];
  history: readonly string[];
};

export function BusinessComplianceAndHistorySection({
  complianceItems,
  recentReports,
  history,
}: BusinessComplianceAndHistorySectionProps) {
  const incompleteItems = complianceItems.filter((item) => !item.completed);
  const onTimeCount = recentReports.filter((item) => item.onTime).length;

  return (
    <div className="space-y-4">
      {incompleteItems.length > 0 ? (
        <div className="flex flex-col gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertTriangle
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400"
            />
            <div className="space-y-1 text-sm">
              <p className="font-medium text-foreground">
                Cần hoàn thiện hồ sơ tuân thủ ({incompleteItems.length}/
                {complianceItems.length} tiêu chí chưa đạt)
              </p>
              <p className="text-xs text-muted-foreground">
                {incompleteItems
                  .map((item) => `${item.label}: ${item.detail}`)
                  .join(' · ')}
              </p>
            </div>
          </div>
          <Button asChild className="shrink-0" size="sm" variant="outline">
            <Link href={'/doanh-nghiep/thong-tin' as Route}>
              Xem hồ sơ tuân thủ
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          </Button>
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileClock aria-hidden="true" className="size-4 text-primary" />
                Lịch sử báo cáo gần đây
              </CardTitle>
              <CardDescription>
                {recentReports.length > 0
                  ? `Đúng hạn ${onTimeCount}/${recentReports.length} kỳ gần nhất.`
                  : 'Các báo cáo đã gửi trước đây.'}
              </CardDescription>
            </div>
            <Button asChild size="sm" variant="ghost">
              <Link href="/doanh-nghiep/bao-cao/lich-su">
                Xem tất cả
                <ArrowRight aria-hidden="true" className="size-3.5" />
              </Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {history.length > 0 ? (
            <ul className="grid gap-2 text-sm md:grid-cols-2">
              {history.map((item) => (
                <li className="rounded-lg border px-3 py-2.5" key={item}>
                  {item}
                </li>
              ))}
            </ul>
          ) : recentReports.length > 0 ? (
            <ul className="grid gap-2.5 md:grid-cols-2">
              {recentReports.map((report) => {
                const statusMeta = REPORT_STATUS_META[report.status];
                return (
                  <li
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-sm"
                    key={report.id}
                  >
                    <div className="space-y-0.5">
                      <p className="font-medium">{report.period}</p>
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Clock aria-hidden="true" className="size-3" />
                        Nộp ngày {report.submittedAt}
                        <span>·</span>
                        <span
                          className={
                            report.onTime
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-amber-600 dark:text-amber-400'
                          }
                        >
                          {report.onTime ? 'Đúng hạn' : 'Nộp sau hạn'}
                        </span>
                      </p>
                    </div>
                    <Badge variant={statusMeta.variant}>
                      {statusMeta.label}
                    </Badge>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              description="Lịch sử sẽ hiển thị sau khi doanh nghiệp gửi báo cáo đầu tiên."
              title="Chưa có báo cáo đã gửi"
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
