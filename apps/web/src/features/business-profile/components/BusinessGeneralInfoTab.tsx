import type { Route } from 'next';
import Link from 'next/link';

import {
  Building2,
  CalendarClock,
  CheckCircle2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  ShieldCheck,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

import type { BusinessInformationData } from '../types';
import {
  EMPTY_INFO_VALUE,
  MONITORING_FREQUENCY_LABELS,
  OPERATING_STATUS_CLASSES,
  OPERATING_STATUS_LABELS,
  formatInfoDate,
  nonEmptyText,
} from '../utils/business-information.mapper';
import {
  CompliancePill,
  InfoField,
  InfoSectionCard,
  MetricTile,
} from './BusinessInformationPrimitives';

function formatMonitoringFrequency(
  compliance: NonNullable<BusinessInformationData['environmentCompliance']>,
) {
  if (compliance.regularMonitoring === 'chua') return 'Không thực hiện';
  if (compliance.regularMonitoring !== 'co') return EMPTY_INFO_VALUE;
  if (!compliance.monitoringFrequency) return 'Có thực hiện';
  if (
    compliance.monitoringFrequency === 'other' &&
    compliance.monitoringCustomMonths
  ) {
    return `1 lần / ${compliance.monitoringCustomMonths} tháng`;
  }
  return MONITORING_FREQUENCY_LABELS[compliance.monitoringFrequency];
}

export function BusinessGeneralInfoTab({
  data,
}: {
  data: BusinessInformationData;
}) {
  const { business, reportCounts, environmentCompliance } = data;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <InfoSectionCard
          title="Thông tin pháp lý & định danh"
          description="Thông tin đăng ký doanh nghiệp thuộc quản lý của Ban Quản lý KCN."
          icon={
            <Building2 aria-hidden="true" className="size-4 text-primary" />
          }
          action={
            <Button asChild size="sm" variant="outline">
              <Link href={'/doanh-nghiep/xac-nhan-thong-tin' as Route}>
                <Pencil aria-hidden="true" className="size-3.5" />
                Cập nhật
              </Link>
            </Button>
          }
        >
          <dl className="grid gap-4 sm:grid-cols-2">
            <InfoField
              className="sm:col-span-2"
              label="Tên doanh nghiệp"
              value={business.name}
              valueClassName="text-base font-semibold"
            />
            <InfoField
              label="Mã số thuế"
              value={business.taxCode}
              valueClassName="font-mono tabular-nums"
            />
            <InfoField label="Khu công nghiệp" value={business.zone.name} />
            <InfoField
              label="Loại hình vốn"
              value={
                business.isFdi
                  ? 'Doanh nghiệp có vốn đầu tư nước ngoài (FDI)'
                  : 'Doanh nghiệp trong nước'
              }
            />
            <InfoField
              label="Trạng thái hoạt động"
              value={
                <Badge
                  variant="outline"
                  className={OPERATING_STATUS_CLASSES[business.operatingStatus]}
                >
                  {OPERATING_STATUS_LABELS[business.operatingStatus]}
                </Badge>
              }
            />
          </dl>
        </InfoSectionCard>

        <InfoSectionCard
          title="Thông tin liên hệ & địa chỉ cơ sở"
          description="Địa chỉ nhà xưởng và kênh tiếp nhận thông báo từ hệ thống."
          icon={<MapPin aria-hidden="true" className="size-4 text-primary" />}
        >
          <dl className="space-y-4">
            <div className="flex items-start gap-3">
              <Mail
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              />
              <InfoField
                className="flex-1"
                label="Email liên hệ / nhận thông báo"
                value={business.email}
                valueClassName="break-all"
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
                label="Số điện thoại doanh nghiệp"
                value={business.phone}
                valueClassName="tabular-nums"
              />
            </div>
            <Separator />
            <div className="flex items-start gap-3">
              <MapPin
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              />
              <InfoField
                className="flex-1"
                label="Địa chỉ trụ sở / nhà xưởng"
                value={business.address}
              />
            </div>
          </dl>
        </InfoSectionCard>
      </div>

      <InfoSectionCard
        title="Thiết lập báo cáo & tình trạng hồ sơ"
        description="Chu kỳ báo cáo định kỳ và thống kê tình hình nộp báo cáo của doanh nghiệp."
        icon={
          <CalendarClock aria-hidden="true" className="size-4 text-primary" />
        }
      >
        <div className="space-y-5">
          <dl className="grid gap-4 sm:grid-cols-3">
            <InfoField
              label="Chu kỳ báo cáo định kỳ"
              value={business.reportCycleType?.name ?? 'Chưa thiết lập'}
              hint={
                business.reportCycleLockedYear
                  ? `Đã cố định trong năm ${business.reportCycleLockedYear}`
                  : 'Có thể điều chỉnh tại trang Xác nhận thông tin'
              }
            />
            <InfoField
              label="Tình trạng xác nhận hồ sơ"
              value={
                business.onboardedAt ? (
                  <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 aria-hidden="true" className="size-4" />
                    Đã xác nhận
                  </span>
                ) : (
                  <span className="text-amber-700 dark:text-amber-300">
                    Chưa xác nhận
                  </span>
                )
              }
              hint={
                business.onboardedAt
                  ? `Ngày xác nhận: ${formatInfoDate(business.onboardedAt)}`
                  : 'Vui lòng hoàn tất xác nhận hồ sơ doanh nghiệp'
              }
            />
            <InfoField
              label="Báo cáo tham chiếu hiện tại"
              value={data.sourceReport?.periodName ?? 'Chưa có báo cáo'}
              hint={
                data.sourceReport?.submittedAt
                  ? `Nộp ngày ${formatInfoDate(data.sourceReport.submittedAt)}`
                  : undefined
              }
            />
          </dl>

          <Separator />

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <MetricTile
              label="Tổng số báo cáo"
              value={String(reportCounts.all)}
              unit="kỳ"
            />
            <MetricTile
              label="Báo cáo đạt yêu cầu"
              tone={reportCounts.approved > 0 ? 'highlight' : 'default'}
              value={String(reportCounts.approved)}
              unit="kỳ"
            />
            <MetricTile
              label="Đang thẩm định"
              value={String(reportCounts.under_review)}
              unit="kỳ"
            />
            <MetricTile
              label="Bản nháp / Cần bổ sung"
              value={String(reportCounts.draft + reportCounts.rejected)}
              unit="kỳ"
            />
          </div>
        </div>
      </InfoSectionCard>

      {environmentCompliance ? (
        <InfoSectionCard
          title="Hồ sơ tuân thủ môi trường & KCN sinh thái"
          description="Tổng hợp từ Bước 2 của báo cáo gần nhất."
          icon={
            <ShieldCheck aria-hidden="true" className="size-4 text-primary" />
          }
        >
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <InfoField
              label="Hồ sơ môi trường (ĐTM / KHBVMT)"
              value={
                <CompliancePill
                  negativeLabel="Chưa có"
                  positive={
                    environmentCompliance.environmentalDocument === null
                      ? null
                      : environmentCompliance.environmentalDocument === 'da_co'
                  }
                  positiveLabel="Đã có"
                />
              }
            />
            <InfoField
              label="Giấy phép môi trường"
              value={
                <CompliancePill
                  negativeLabel="Chưa có"
                  positive={
                    environmentCompliance.environmentalPermit === null
                      ? null
                      : environmentCompliance.environmentalPermit === 'da_cap'
                  }
                  positiveLabel="Đã cấp"
                />
              }
            />
            <InfoField
              label="Chứng nhận ISO 14001"
              value={
                <CompliancePill
                  negativeLabel="Chưa áp dụng"
                  positive={
                    environmentCompliance.iso14001 === null
                      ? null
                      : environmentCompliance.iso14001 === 'da_chung_nhan'
                  }
                  positiveLabel="Đã chứng nhận"
                />
              }
            />
            <InfoField
              label="Sản xuất sạch hơn (CP / RECP)"
              value={
                <CompliancePill
                  negativeLabel="Chưa tham gia"
                  positive={
                    environmentCompliance.cleanProduction === null
                      ? null
                      : environmentCompliance.cleanProduction ===
                        'da_trien_khai'
                  }
                  positiveLabel="Đã triển khai"
                />
              }
            />
            <InfoField
              label="Quan trắc định kỳ"
              value={formatMonitoringFrequency(environmentCompliance)}
              hint={
                nonEmptyText(environmentCompliance.monitoringParameters)
                  ? `Thông số: ${environmentCompliance.monitoringParameters}`
                  : undefined
              }
            />
            <InfoField
              label="Kết nối quan trắc tự động về KCN"
              value={
                <CompliancePill
                  negativeLabel="Chưa kết nối"
                  positive={
                    environmentCompliance.automaticConnection === null
                      ? null
                      : environmentCompliance.automaticConnection === 'co'
                  }
                  positiveLabel="Đã kết nối"
                />
              }
            />
          </dl>
        </InfoSectionCard>
      ) : null}
    </div>
  );
}
