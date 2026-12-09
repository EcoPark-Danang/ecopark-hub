import Link from 'next/link';

import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileClock,
  ShieldCheck,
} from 'lucide-react';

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
import { cn } from '@/lib/utils';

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
  const completedCount = complianceItems.filter(
    (item) => item.completed,
  ).length;
  const onTimeCount = recentReports.filter((item) => item.onTime).length;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck
                  aria-hidden="true"
                  className="size-4 text-primary"
                />
                Checklist tuân thủ môi trường
              </CardTitle>
              <CardDescription>
                Tổng hợp hồ sơ pháp lý và tiêu chuẩn môi trường từ kỳ gần nhất.
              </CardDescription>
            </div>
            <Badge variant="secondary">
              {completedCount}/{complianceItems.length} đạt
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {complianceItems.map((item) => (
            <div
              className={cn(
                'flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-sm',
                item.completed
                  ? 'border-border/70 bg-card'
                  : 'border-amber-500/30 bg-amber-500/5',
              )}
              key={item.key}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                {item.completed ? (
                  <CheckCircle2
                    aria-hidden="true"
                    className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                  />
                ) : (
                  <AlertTriangle
                    aria-hidden="true"
                    className="size-4 shrink-0 text-amber-600 dark:text-amber-400"
                  />
                )}
                <span className="truncate font-medium">{item.label}</span>
              </div>
              <span
                className={cn(
                  'shrink-0 text-xs font-medium',
                  item.completed
                    ? 'text-muted-foreground'
                    : 'text-amber-700 dark:text-amber-400',
                )}
              >
                {item.detail}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="flex flex-col">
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
        <CardContent className="flex-1">
          {history.length > 0 ? (
            <ul className="space-y-2 text-sm">
              {history.map((item) => (
                <li className="rounded-lg border px-3 py-2.5" key={item}>
                  {item}
                </li>
              ))}
            </ul>
          ) : recentReports.length > 0 ? (
            <ul className="space-y-2.5">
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
