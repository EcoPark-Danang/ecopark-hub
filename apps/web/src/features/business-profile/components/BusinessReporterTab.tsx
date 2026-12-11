import type { Route } from 'next';
import Link from 'next/link';

import {
  ArrowRight,
  Briefcase,
  History,
  Mail,
  Phone,
  ShieldCheck,
  UserCheck,
  UserCircle2,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  REPORT_HISTORY_STATUS_CLASSES,
  REPORT_HISTORY_STATUS_LABELS,
} from '@/features/report-history/constants';

import type { BusinessInformationData } from '../types';
import {
  EMPTY_INFO_VALUE,
  formatInfoDateTime,
} from '../utils/business-information.mapper';
import {
  EmptyReportSectionNotice,
  InfoField,
  InfoSectionCard,
} from './BusinessInformationPrimitives';

const ACCOUNT_STATUS_LABELS: Record<
  BusinessInformationData['account']['status'],
  string
> = {
  active: 'Đang hoạt động',
  invited: 'Chờ kích hoạt',
  disabled: 'Tạm khóa',
};

export function BusinessReporterTab({
  data,
}: {
  data: BusinessInformationData;
}) {
  const { reporter, account, recentReports, sourceReport } = data;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <InfoSectionCard
          title="Người cung cấp thông tin & thực hiện báo cáo"
          description={
            sourceReport
              ? `Thông tin người phụ trách khai báo trong kỳ ${sourceReport.periodName}.`
              : 'Thông tin người phụ trách được ghi nhận khi hoàn tất Bước 1 của báo cáo.'
          }
          icon={
            <UserCheck aria-hidden="true" className="size-4 text-primary" />
          }
        >
          {reporter ? (
            <dl className="space-y-4">
              <div className="flex items-start gap-3">
                <UserCircle2
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                />
                <InfoField
                  className="flex-1"
                  label="Họ và tên người báo cáo"
                  value={reporter.contactName}
                  valueClassName="text-base font-semibold"
                />
              </div>
              <Separator />
              <div className="flex items-start gap-3">
                <Briefcase
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                />
                <InfoField
                  className="flex-1"
                  label="Chức danh / Phòng ban"
                  value={reporter.titleDepartment}
                />
              </div>
              <Separator />
              <div className="flex items-start gap-3">
                <Phone
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                />
                <InfoField
                  className="flex-1"
                  label="Số điện thoại liên hệ"
                  value={reporter.phone}
                  valueClassName="tabular-nums"
                />
              </div>
            </dl>
          ) : (
            <EmptyReportSectionNotice
              title="Chưa có thông tin người nộp báo cáo"
              description="Khi doanh nghiệp hoàn tất Bước 1 trong kỳ báo cáo môi trường, thông tin người phụ trách sẽ tự động hiển thị tại đây."
            />
          )}
        </InfoSectionCard>

        <InfoSectionCard
          title="Tài khoản cổng doanh nghiệp"
          description="Tài khoản đang đăng nhập sử dụng hệ thống Ecopark Hub."
          icon={
            <ShieldCheck aria-hidden="true" className="size-4 text-primary" />
          }
          action={
            <Button asChild size="sm" variant="outline">
              <Link href={'/doanh-nghiep/ho-so' as Route}>
                Quản lý tài khoản
              </Link>
            </Button>
          }
        >
          <dl className="space-y-4">
            <div className="flex items-start gap-3">
              <UserCircle2
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              />
              <InfoField
                className="flex-1"
                label="Tên hiển thị tài khoản"
                value={account.fullName}
                valueClassName="font-semibold"
              />
            </div>
            <Separator />
            <div className="flex items-start gap-3">
              <Mail
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              />
              <InfoField
                className="flex-1"
                label="Email đăng nhập"
                value={account.email}
                valueClassName="break-all"
              />
            </div>
            <Separator />
            <div className="grid gap-4 sm:grid-cols-2">
              <InfoField
                label="Số điện thoại tài khoản"
                value={account.phone ?? 'Chưa cập nhật'}
                valueClassName="tabular-nums"
              />
              <InfoField
                label="Trạng thái tài khoản"
                value={
                  <Badge
                    variant={
                      account.status === 'active' ? 'secondary' : 'destructive'
                    }
                  >
                    {ACCOUNT_STATUS_LABELS[account.status]}
                  </Badge>
                }
              />
            </div>
          </dl>
        </InfoSectionCard>
      </div>

      <InfoSectionCard
        title="Lịch sử thực hiện & nộp báo cáo gần đây"
        description="Danh sách tối đa 5 kỳ báo cáo gần nhất của doanh nghiệp."
        icon={<History aria-hidden="true" className="size-4 text-primary" />}
        action={
          <Button asChild size="sm" variant="ghost">
            <Link href={'/doanh-nghiep/bao-cao/lich-su' as Route}>
              Xem tất cả
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          </Button>
        }
      >
        {recentReports.length === 0 ? (
          <EmptyReportSectionNotice
            title="Chưa có lịch sử nộp báo cáo"
            description="Sau khi doanh nghiệp tạo hoặc gửi báo cáo đầu tiên, lịch sử người thực hiện sẽ hiển thị tại đây."
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kỳ báo cáo</TableHead>
                  <TableHead>Người thực hiện</TableHead>
                  <TableHead className="text-center">Lần nộp</TableHead>
                  <TableHead>Thời điểm nộp</TableHead>
                  <TableHead>Trạng thái</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentReports.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">
                      {item.period.name}
                    </TableCell>
                    <TableCell>
                      {item.createdBy?.fullName ?? EMPTY_INFO_VALUE}
                    </TableCell>
                    <TableCell className="text-center tabular-nums">
                      Lần {item.submissionNumber}
                    </TableCell>
                    <TableCell className="tabular-nums text-muted-foreground">
                      {formatInfoDateTime(item.submittedAt)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={REPORT_HISTORY_STATUS_CLASSES[item.status]}
                        variant="outline"
                      >
                        {REPORT_HISTORY_STATUS_LABELS[item.status]}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </InfoSectionCard>
    </div>
  );
}
