import { Building, CircleAlert, ClipboardCheck, FileText } from 'lucide-react';

import { PageHeader } from '@/components/shared/PageHeader';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import { KpiCard } from './KpiCard';

const KPIS = [
  {
    label: 'Doanh nghiệp',
    value: '128',
    hint: '4 doanh nghiệp mới trong tháng',
    icon: Building,
  },
  {
    label: 'Báo cáo đã nộp',
    value: '342',
    hint: 'Tăng 12% so với tháng trước',
    icon: FileText,
  },
  {
    label: 'Chờ duyệt',
    value: '27',
    hint: 'Cần cán bộ quản lý xử lý',
    icon: ClipboardCheck,
  },
  {
    label: 'Quá hạn',
    value: '5',
    hint: 'Đã gửi nhắc nhở',
    icon: CircleAlert,
  },
] as const;

const MONTHS = [
  { label: 'T1', value: 38 },
  { label: 'T2', value: 52 },
  { label: 'T3', value: 47 },
  { label: 'T4', value: 64 },
  { label: 'T5', value: 58 },
  { label: 'T6', value: 73 },
] as const;

const RECENT_REPORTS = [
  {
    business: 'Công ty TNHH Minh Phát',
    period: 'Quý III/2026',
    status: 'Chờ duyệt',
    variant: 'secondary' as const,
  },
  {
    business: 'Công ty CP Đại Phát',
    period: 'Quý III/2026',
    status: 'Đã duyệt',
    variant: 'default' as const,
  },
  {
    business: 'Công ty TNHH An Khang',
    period: 'Quý II/2026',
    status: 'Quá hạn',
    variant: 'destructive' as const,
  },
] as const;

const MAX_REPORT_COUNT = Math.max(...MONTHS.map((month) => month.value));

export function DashboardPlaceholder() {
  return (
    <div>
      <PageHeader
        actions={<Badge variant="secondary">Dữ liệu minh họa</Badge>}
        description="Tổng hợp tình hình doanh nghiệp và báo cáo môi trường trong khu công nghiệp."
        title="Tổng quan"
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {KPIS.map((kpi) => (
          <KpiCard
            hint={kpi.hint}
            icon={kpi.icon}
            key={kpi.label}
            label={kpi.label}
            value={kpi.value}
          />
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Báo cáo theo tháng</CardTitle>
            <CardDescription>
              Số lượng báo cáo đã nộp trong 6 tháng gần nhất.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div
              aria-label="Biểu đồ minh họa báo cáo theo tháng"
              className="flex h-64 items-end gap-3 rounded-md border border-dashed p-4"
              role="img"
            >
              {MONTHS.map((month) => (
                <div
                  className="flex flex-1 flex-col items-center gap-2"
                  key={month.label}
                >
                  <div className="flex w-full flex-1 items-end">
                    <div
                      className="w-full rounded-t-md bg-primary/70"
                      style={{
                        height: `${Math.round((month.value / MAX_REPORT_COUNT) * 100)}%`,
                      }}
                    />
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {month.label}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Trạng thái xử lý</CardTitle>
            <CardDescription>Phân bổ báo cáo theo trạng thái.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              ['Đã duyệt', '62%'],
              ['Chờ duyệt', '24%'],
              ['Cần bổ sung', '9%'],
              ['Quá hạn', '5%'],
            ].map(([label, percentage]) => (
              <div className="space-y-2" key={label}>
                <div className="flex items-center justify-between text-sm">
                  <span>{label}</span>
                  <span className="text-muted-foreground">{percentage}</span>
                </div>
                <div className="h-2 w-full rounded-full bg-muted">
                  <div
                    className="h-2 rounded-full bg-primary/70"
                    style={{ width: percentage }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Báo cáo gần đây</CardTitle>
          <CardDescription>
            Danh sách minh họa, chưa kết nối dữ liệu thật.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Doanh nghiệp</TableHead>
                <TableHead>Kỳ báo cáo</TableHead>
                <TableHead>Trạng thái</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {RECENT_REPORTS.map((report) => (
                <TableRow key={`${report.business}-${report.period}`}>
                  <TableCell className="font-medium">
                    {report.business}
                  </TableCell>
                  <TableCell>{report.period}</TableCell>
                  <TableCell>
                    <Badge variant={report.variant}>{report.status}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
