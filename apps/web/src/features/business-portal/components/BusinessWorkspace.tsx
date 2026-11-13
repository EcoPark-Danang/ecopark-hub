import type { Route } from 'next';
import Link from 'next/link';

import { Building2, FileCheck2, FileText } from 'lucide-react';

import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

import {
  REPORTING_STEPS,
  type ReportingStepKey,
  getReportingProgress,
} from '../config/reporting-steps';

export type BusinessWorkspaceProps = {
  reportingCycle: string;
  reportStatus: 'Chưa nộp' | 'Đang soạn' | 'Sẵn sàng nộp' | 'Đã nộp';
  draft: {
    currentStep: ReportingStepKey;
    completedSteps: readonly ReportingStepKey[];
  };
  history: readonly string[];
};

export function BusinessWorkspace({
  reportingCycle,
  reportStatus,
  draft,
  history,
}: BusinessWorkspaceProps) {
  const progress = getReportingProgress(draft.currentStep, [
    ...draft.completedSteps,
  ]);
  const currentStep = REPORTING_STEPS.find(
    (step) => step.key === draft.currentStep,
  );
  const actionLabel =
    reportStatus === 'Sẵn sàng nộp' ? 'Nộp báo cáo' : 'Tiếp tục báo cáo';
  // A report without progress starts at step 0 (business & period setup).
  const reportHref = (
    progress.completedSteps.length > 0 && currentStep
      ? `/doanh-nghiep/bao-cao/nop-bao-cao/${currentStep.routeSegment}`
      : '/doanh-nghiep/bao-cao/nop-bao-cao'
  ) as Route;

  return (
    <>
      <PageHeader
        actions={<Badge variant="secondary">Doanh nghiệp</Badge>}
        description="Quản lý thông tin của doanh nghiệp và hoàn tất báo cáo môi trường theo từng bước."
        title="Tổng quan doanh nghiệp"
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 aria-hidden="true" className="size-5" />
              Hồ sơ doanh nghiệp
            </CardTitle>
            <CardDescription>
              Thông tin đã được xác nhận khi onboarding.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs text-muted-foreground">Trạng thái hồ sơ</p>
              <p className="font-medium">Đã xác nhận</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">
                Kỳ báo cáo hiện tại
              </p>
              <p className="font-medium">{reportingCycle}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileCheck2 aria-hidden="true" className="size-5" />
              Báo cáo hiện tại
            </CardTitle>
            <CardDescription>{reportingCycle}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Badge
              variant={reportStatus === 'Sẵn sàng nộp' ? 'default' : 'outline'}
            >
              {reportStatus}
            </Badge>
            <Button asChild className="w-full" size="lg">
              <Link href={reportHref}>
                <FileText aria-hidden="true" className="size-4" />
                {actionLabel}
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Tiến độ báo cáo</CardTitle>
          <CardDescription>
            Đang ở bước: {currentStep?.label} · {progress.completedSteps.length}
            /9 bước hoàn tất
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div
            aria-label={`Đã hoàn tất ${progress.percent}%`}
            className="h-2 rounded-full bg-muted"
            role="progressbar"
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={progress.percent}
          >
            <div
              className="h-2 rounded-full bg-primary"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
          <ol className="grid gap-2 md:grid-cols-3">
            {REPORTING_STEPS.map((step, index) => {
              const completed = progress.completedSteps.includes(step.key);
              const current = step.key === draft.currentStep;
              return (
                <li
                  className="flex items-center gap-2 rounded-md border p-3 text-sm"
                  key={step.key}
                >
                  <span className="text-muted-foreground">{index + 1}.</span>
                  <span
                    className={current ? 'font-medium text-primary' : undefined}
                  >
                    {step.label}
                  </span>
                  {completed ? (
                    <Badge className="ml-auto" variant="secondary">
                      Đã xong
                    </Badge>
                  ) : null}
                </li>
              );
            })}
          </ol>
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Lịch sử báo cáo</CardTitle>
          <CardDescription>Các báo cáo đã gửi trước đây.</CardDescription>
        </CardHeader>
        <CardContent>
          {history.length ? (
            <ul className="space-y-2 text-sm">
              {history.map((item) => (
                <li className="rounded-md border p-3" key={item}>
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              description="Lịch sử sẽ hiển thị sau khi doanh nghiệp gửi báo cáo đầu tiên."
              title="Chưa có báo cáo đã gửi"
            />
          )}
        </CardContent>
      </Card>
    </>
  );
}
