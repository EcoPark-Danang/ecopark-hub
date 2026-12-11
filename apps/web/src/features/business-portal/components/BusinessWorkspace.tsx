import type { Route } from 'next';
import Link from 'next/link';

import {
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  Droplets,
  FileCheck2,
  FileText,
  Flame,
  Recycle,
  TrendingDown,
  TrendingUp,
  Zap,
} from 'lucide-react';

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
import { cn } from '@/lib/utils';

import {
  REPORTING_STEPS,
  type ReportingStepKey,
  getReportingProgress,
} from '../config/reporting-steps';
import {
  type BusinessOverviewMetrics,
  SAMPLE_BUSINESS_OVERVIEW,
} from '../data/sample-business-overview';
import { BusinessComplianceAndHistorySection } from './BusinessComplianceAndHistorySection';
import { BusinessTrendChartCard } from './BusinessTrendChartCard';
import { BusinessWasteAndWaterSection } from './BusinessWasteAndWaterSection';

function formatVi(value: number, maxFractionDigits = 1): string {
  return new Intl.NumberFormat('vi-VN', {
    maximumFractionDigits: maxFractionDigits,
  }).format(value);
}

export type BusinessWorkspaceProps = {
  businessName?: string;
  zoneName?: string;
  reportingCycle: string;
  reportStatus: 'Chưa nộp' | 'Đang soạn' | 'Sẵn sàng nộp' | 'Đã nộp';
  draft: {
    currentStep: ReportingStepKey;
    completedSteps: readonly ReportingStepKey[];
  };
  history: readonly string[];
  overviewMetrics?: BusinessOverviewMetrics;
};

export function BusinessWorkspace({
  businessName,
  zoneName,
  reportingCycle,
  reportStatus,
  draft,
  history,
  overviewMetrics = SAMPLE_BUSINESS_OVERVIEW,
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

  const wwtpLoadPercent =
    overviewMetrics.wastewaterCapacityM3PerDay > 0
      ? Math.round(
          (overviewMetrics.wastewaterFlowM3PerDay /
            overviewMetrics.wastewaterCapacityM3PerDay) *
            100,
        )
      : 0;
  const hazardousSharePercent =
    overviewMetrics.solidWasteTotalTons > 0
      ? (overviewMetrics.hazardousWasteTons /
          overviewMetrics.solidWasteTotalTons) *
        100
      : 0;
  const renewableSharePercent =
    overviewMetrics.totalElectricityMwh > 0
      ? (overviewMetrics.renewableEnergyMwh /
          overviewMetrics.totalElectricityMwh) *
        100
      : 0;
  const complianceCompleted = overviewMetrics.complianceItems.filter(
    (item) => item.completed,
  ).length;

  const headerDescription =
    businessName && zoneName
      ? `${businessName} · ${zoneName} — Theo dõi kỳ báo cáo, chỉ số môi trường và xu hướng phát thải nhiều năm.`
      : 'Quản lý thông tin môi trường của doanh nghiệp, theo dõi xu hướng nhiều năm và hoàn tất báo cáo theo kỳ.';

  return (
    <div className="space-y-6">
      <PageHeader
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">Dữ liệu phân tích minh họa</Badge>
            <Badge variant="secondary">Doanh nghiệp</Badge>
          </div>
        }
        description={headerDescription}
        title="Tổng quan doanh nghiệp"
      />

      {/* Tier 1: Actionable current cycle & 6-step progress */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-1">
                <CardTitle className="flex items-center gap-2">
                  <Building2
                    aria-hidden="true"
                    className="size-4 text-primary"
                  />
                  Tiến độ báo cáo kỳ hiện tại
                </CardTitle>
                <CardDescription>
                  Đang ở bước: {currentStep?.label} ·{' '}
                  {progress.completedSteps.length}/{REPORTING_STEPS.length} bước
                  hoàn tất
                </CardDescription>
              </div>
              <Badge variant="secondary">{reportingCycle}</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Mức độ hoàn thiện hồ sơ báo cáo</span>
                <span className="font-semibold text-foreground tabular-nums">
                  {progress.percent}%
                </span>
              </div>
              <div
                aria-label={`Đã hoàn tất ${progress.percent}%`}
                aria-valuemax={100}
                aria-valuemin={0}
                aria-valuenow={progress.percent}
                className="h-2 rounded-full bg-muted"
                role="progressbar"
              >
                <div
                  className="h-2 rounded-full bg-primary transition-all"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
            </div>

            <ol className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {REPORTING_STEPS.map((step, index) => {
                const completed = progress.completedSteps.includes(step.key);
                const current = step.key === draft.currentStep;
                return (
                  <li
                    className={cn(
                      'flex items-center gap-2 rounded-lg border px-3 py-2 text-xs transition-colors',
                      current
                        ? 'border-primary/50 bg-primary/5'
                        : completed
                          ? 'border-emerald-500/30 bg-emerald-500/5'
                          : 'bg-card',
                    )}
                    key={step.key}
                  >
                    {completed ? (
                      <CheckCircle2
                        aria-hidden="true"
                        className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                      />
                    ) : (
                      <span
                        className={cn(
                          'flex size-4 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold',
                          current
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-muted-foreground',
                        )}
                      >
                        {index + 1}
                      </span>
                    )}
                    <span
                      className={cn(
                        'truncate',
                        current && 'font-semibold text-primary',
                      )}
                    >
                      {step.label}
                    </span>
                  </li>
                );
              })}
            </ol>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <FileCheck2
                    aria-hidden="true"
                    className="size-4 text-primary"
                  />
                  Báo cáo hiện tại
                </CardTitle>
                <CardDescription>{reportingCycle}</CardDescription>
              </div>
              <Badge
                variant={
                  reportStatus === 'Sẵn sàng nộp' ? 'default' : 'outline'
                }
              >
                {reportStatus}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2 rounded-lg bg-muted/40 p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <CalendarClock aria-hidden="true" className="size-3.5" />
                  Hạn nộp kỳ này
                </span>
                <span className="font-semibold tabular-nums">
                  {overviewMetrics.deadlineLabel}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Thời gian còn lại</span>
                <span className="font-medium text-primary tabular-nums">
                  Còn {overviewMetrics.daysRemaining} ngày
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 border-t pt-2">
                <span className="text-muted-foreground">
                  Hồ sơ doanh nghiệp
                </span>
                <Link
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                  href={'/doanh-nghiep/thong-tin' as Route}
                >
                  Xem thông tin
                  <ArrowRight aria-hidden="true" className="size-3" />
                </Link>
              </div>
            </div>

            <div className="space-y-2">
              <Button asChild className="w-full" size="lg">
                <Link href={reportHref}>
                  <FileText aria-hidden="true" className="size-4" />
                  {actionLabel}
                </Link>
              </Button>
              <Button asChild className="w-full" size="sm" variant="outline">
                <Link href="/doanh-nghiep/bao-cao/lich-su">
                  Xem lịch sử báo cáo
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tier 2: Environmental KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Tải hệ thống XLNT
            </CardTitle>
            <Droplets aria-hidden="true" className="size-4 text-primary" />
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-2xl font-bold tracking-tight tabular-nums">
                {wwtpLoadPercent}%
              </p>
              <span className="inline-flex items-center gap-0.5 text-xs font-medium text-emerald-600 tabular-nums dark:text-emerald-400">
                <TrendingDown aria-hidden="true" className="size-3.5" />
                {formatVi(overviewMetrics.wastewaterDeltaPercent)}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={cn(
                  'h-full rounded-full',
                  wwtpLoadPercent > 85 ? 'bg-amber-500' : 'bg-primary',
                )}
                style={{ width: `${Math.min(wwtpLoadPercent, 100)}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground tabular-nums">
              {formatVi(overviewMetrics.wastewaterFlowM3PerDay, 0)} /{' '}
              {formatVi(overviewMetrics.wastewaterCapacityM3PerDay, 0)} m³/ngày
              · An toàn
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Tổng chất thải rắn
            </CardTitle>
            <Recycle aria-hidden="true" className="size-4 text-primary" />
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-2xl font-bold tracking-tight tabular-nums">
                {formatVi(overviewMetrics.solidWasteTotalTons)}{' '}
                <span className="text-sm font-normal text-muted-foreground">
                  tấn
                </span>
              </p>
              <span className="inline-flex items-center gap-0.5 text-xs font-medium text-emerald-600 tabular-nums dark:text-emerald-400">
                <TrendingDown aria-hidden="true" className="size-3.5" />
                {formatVi(overviewMetrics.solidWasteDeltaPercent)}%
              </span>
            </div>
            <p className="text-xs text-muted-foreground tabular-nums">
              CTNH: {formatVi(overviewMetrics.hazardousWasteTons)} tấn (
              {formatVi(hazardousSharePercent)}%) · Đã giảm so với kỳ trước
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Tỷ lệ điện tái tạo
            </CardTitle>
            <Zap aria-hidden="true" className="size-4 text-primary" />
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-2xl font-bold tracking-tight tabular-nums">
                {formatVi(renewableSharePercent)}%
              </p>
              <span className="inline-flex items-center gap-0.5 text-xs font-medium text-emerald-600 tabular-nums dark:text-emerald-400">
                <TrendingUp aria-hidden="true" className="size-3.5" />+
                {formatVi(overviewMetrics.renewableDeltaPercent)}%
              </span>
            </div>
            <p className="text-xs text-muted-foreground tabular-nums">
              {formatVi(overviewMetrics.renewableEnergyMwh, 0)} /{' '}
              {formatVi(overviewMetrics.totalElectricityMwh, 0)} MWh/tháng từ
              điện mặt trời
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Phát thải CO₂e & Hồ sơ
            </CardTitle>
            <Flame aria-hidden="true" className="size-4 text-primary" />
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-2xl font-bold tracking-tight tabular-nums">
                {formatVi(overviewMetrics.co2TonsPerYear, 0)}{' '}
                <span className="text-sm font-normal text-muted-foreground">
                  tCO₂e
                </span>
              </p>
              <span className="inline-flex items-center gap-0.5 text-xs font-medium text-emerald-600 tabular-nums dark:text-emerald-400">
                <TrendingDown aria-hidden="true" className="size-3.5" />
                {formatVi(overviewMetrics.co2DeltaPercent)}%
              </span>
            </div>
            <p className="text-xs text-muted-foreground tabular-nums">
              Tuân thủ hồ sơ MT:{' '}
              <Link
                className="font-medium text-foreground underline-offset-2 hover:text-primary hover:underline"
                href={'/doanh-nghiep/thong-tin' as Route}
              >
                {complianceCompleted}/{overviewMetrics.complianceItems.length}{' '}
                tiêu chí đạt
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tier 3: Multi-year environmental trends */}
      <BusinessTrendChartCard trends={overviewMetrics.trends} />

      {/* Tier 4: Solid waste donut + Wastewater influent/effluent comparison */}
      <BusinessWasteAndWaterSection
        exchangedByproductTons={overviewMetrics.exchangedByproductTons}
        recyclingRevenueMillionVnd={overviewMetrics.recyclingRevenueMillionVnd}
        wasteBreakdown={overviewMetrics.wasteBreakdown}
        wastewaterParameters={overviewMetrics.wastewaterParameters}
      />

      {/* Tier 5: Actionable compliance reminder + Recent report history */}
      <BusinessComplianceAndHistorySection
        complianceItems={overviewMetrics.complianceItems}
        history={history}
        recentReports={overviewMetrics.recentReports}
      />
    </div>
  );
}
