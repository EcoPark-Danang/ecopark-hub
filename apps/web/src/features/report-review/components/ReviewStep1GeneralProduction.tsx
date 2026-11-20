import type { ReactNode } from 'react';

import type { ReviewStep1GeneralProductionData } from '../types';
import { EMPTY_VALUE, formatReviewNumber } from '../utils/format';
import {
  ReviewInlineMetric,
  ReviewSectionHeading,
  ReviewSubsection,
  ReviewTag,
} from './ReviewPrimitives';

function isPositive(value: number | null) {
  return value !== null && value > 0;
}

function DescriptionColumn({ children }: { children: ReactNode }) {
  return (
    <dl className="flex min-w-0 flex-col gap-3.5 border-slate-200 p-3.5 max-md:border-t max-md:first:border-t-0 md:row-span-2 md:grid md:grid-rows-subgrid md:border-l md:first:border-l-0">
      {children}
    </dl>
  );
}

function DescriptionItem({
  label,
  hideLabel = false,
  children,
}: {
  label: string;
  /** Keep the label for screen readers only. */
  hideLabel?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt
        className={hideLabel ? 'sr-only' : 'text-xs leading-4 text-slate-500'}
      >
        {label}
      </dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

function BusinessDescriptions({
  business,
  reporter,
}: Pick<ReviewStep1GeneralProductionData, 'business' | 'reporter'>) {
  return (
    <div className="grid overflow-hidden rounded-[4px] border border-slate-200 bg-slate-50/50 md:grid-cols-3">
      <DescriptionColumn>
        <DescriptionItem label="Tên Doanh nghiệp">
          <span className="text-sm font-bold leading-5 text-slate-900">
            {business.name}
          </span>
        </DescriptionItem>
        <DescriptionItem label="Mã số thuế">
          <span className="text-sm font-semibold leading-5 text-slate-800 tabular-nums">
            {business.taxCode}
          </span>
        </DescriptionItem>
      </DescriptionColumn>
      <DescriptionColumn>
        <DescriptionItem label="Khu công nghiệp">
          <span className="text-sm font-semibold leading-5 text-slate-800">
            {business.zoneName}
          </span>
        </DescriptionItem>
        <DescriptionItem label="Địa chỉ nhà xưởng">
          <span className="text-sm leading-5 text-slate-800">
            {business.address ?? EMPTY_VALUE}
          </span>
        </DescriptionItem>
      </DescriptionColumn>
      <DescriptionColumn>
        <DescriptionItem label="Người thực hiện báo cáo">
          <span className="text-sm font-semibold leading-5 text-slate-900">
            {reporter?.name ?? EMPTY_VALUE}
          </span>
        </DescriptionItem>
        <DescriptionItem hideLabel label="Chức vụ và số điện thoại">
          <span className="block text-xs leading-4 text-slate-500">
            {reporter?.title ?? EMPTY_VALUE}
          </span>
          <span className="mt-1 block text-sm leading-5 text-slate-800 tabular-nums">
            {reporter?.phone ?? EMPTY_VALUE}
          </span>
        </DescriptionItem>
      </DescriptionColumn>
    </div>
  );
}

function formatPeople(value: number | null) {
  return `${formatReviewNumber(value)} người`;
}

function SectorAndWorkforce({
  production,
}: Pick<ReviewStep1GeneralProductionData, 'production'>) {
  return (
    <ReviewSubsection
      hint="Nhân sự hiện diện thường xuyên"
      title="1. Lĩnh vực & Nhân sự"
    >
      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-1">
          <span className="text-xs leading-4 text-slate-500">
            Lĩnh vực chính
          </span>
          <span className="text-sm font-semibold leading-5 text-slate-800">
            {production.sector ?? EMPTY_VALUE}
          </span>
        </div>
        <div className="flex flex-col gap-1">
          <p className="leading-5">
            <span className="text-xs text-slate-500">Tổng lao động: </span>
            <span className="text-sm font-semibold text-slate-900">
              {formatPeople(production.totalEmployees)}
            </span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            <ReviewTag tone="success">
              Chính thức: {formatPeople(production.fullTimeWorkers)}
            </ReviewTag>
            <ReviewTag>
              Thời vụ: {formatPeople(production.seasonalWorkers)}
            </ReviewTag>
            <ReviewTag>
              Nhà thầu/Khác: {formatPeople(production.otherWorkers)}
            </ReviewTag>
          </div>
        </div>
      </div>
    </ReviewSubsection>
  );
}

function MaterialsAndCapacity({
  production,
}: Pick<ReviewStep1GeneralProductionData, 'production'>) {
  return (
    <ReviewSubsection
      hint="Định mức tháng"
      title="2. Nguyên vật liệu & Công suất"
    >
      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-1">
          <span className="text-xs leading-4 text-slate-500">
            Nguyên vật liệu chính
          </span>
          {production.materials.length > 0 ? (
            <ul className="flex flex-col gap-1">
              {production.materials.map((material) => (
                <li
                  className="flex justify-between gap-4 border-b border-slate-100 pb-1 text-xs leading-4 last:border-b-0 last:pb-0"
                  key={material.name}
                >
                  <span className="text-slate-700">• {material.name}:</span>
                  <span className="shrink-0 font-medium text-slate-900">
                    {material.quantity === null
                      ? EMPTY_VALUE
                      : `~${formatReviewNumber(material.quantity)} ${material.unit}`}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <span className="text-xs leading-4 text-slate-400">
              Chưa khai báo
            </span>
          )}
        </div>
        <div className="flex flex-col gap-1 rounded-[4px] border border-slate-100 bg-slate-50/60 p-3.5">
          <span className="text-xs leading-4 text-slate-500">
            Công suất thiết kế nhà máy
          </span>
          <p className="mt-1 leading-6">
            <span className="text-base font-bold text-slate-900">
              {formatReviewNumber(production.plantCapacity.quantity)}
            </span>{' '}
            <span className="text-xs text-slate-600">
              {production.plantCapacity.unit}
            </span>
          </p>
          <div className="mt-1 flex items-center gap-2">
            <span className="text-[11px] leading-4 text-slate-500">
              Tỷ lệ vận hành:
            </span>
            <span className="rounded-[4px] border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold leading-4 text-emerald-700">
              {production.operatingRatePercent === null
                ? EMPTY_VALUE
                : `${formatReviewNumber(production.operatingRatePercent)}%`}
            </span>
          </div>
        </div>
      </div>
    </ReviewSubsection>
  );
}

const METRIC_GRID = 'grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4';

function WaterAndElectricity({
  resources,
}: Pick<ReviewStep1GeneralProductionData, 'resources'>) {
  return (
    <ReviewSubsection
      hint="Hóa đơn công tơ & Trạm cấp"
      title="3. Nước & Điện năng sử dụng (TB/tháng)"
    >
      <div className={METRIC_GRID}>
        <ReviewInlineMetric
          label="Điện lưới"
          unit="kWh/tháng"
          value={formatReviewNumber(resources.gridElectricityKwhPerMonth)}
        />
        <ReviewInlineMetric
          label="Điện áp mái tự dùng"
          tone={isPositive(resources.rooftopSolarKwp) ? 'highlight' : 'default'}
          unit="kWp"
          value={formatReviewNumber(resources.rooftopSolarKwp)}
        />
        <ReviewInlineMetric
          label="Nước sạch KCN"
          unit="m³/tháng"
          value={formatReviewNumber(resources.cleanWaterM3PerMonth)}
        />
        <ReviewInlineMetric
          label="Công suất lò hơi"
          unit="tấn/h"
          value={formatReviewNumber(resources.boilerCapacityTonPerHour)}
        />
      </div>
    </ReviewSubsection>
  );
}

function DirectFuels({
  fuels,
}: Pick<ReviewStep1GeneralProductionData, 'fuels'>) {
  return (
    <ReviewSubsection
      hint="Nguồn đốt nhiệt & Lò nung"
      title="4. Nhiên liệu đốt trực tiếp (TB/tháng)"
    >
      <div className={METRIC_GRID}>
        <ReviewInlineMetric
          label="Than"
          unit="tấn/tháng"
          value={formatReviewNumber(fuels.coalTonPerMonth)}
        />
        <ReviewInlineMetric
          label="Sinh khối Biomass"
          tone={isPositive(fuels.biomassTonPerMonth) ? 'highlight' : 'default'}
          unit="tấn/tháng"
          value={formatReviewNumber(fuels.biomassTonPerMonth)}
        />
        <ReviewInlineMetric
          label="Khí LPG"
          unit="kg/tháng"
          value={formatReviewNumber(fuels.lpgKgPerMonth)}
        />
        <ReviewInlineMetric
          label="Dầu DO/FO"
          unit="lít/tháng"
          value={formatReviewNumber(fuels.oilLitrePerMonth)}
        />
      </div>
    </ReviewSubsection>
  );
}

function EnergyCosts({
  costs,
}: Pick<ReviewStep1GeneralProductionData, 'costs'>) {
  return (
    <ReviewSubsection
      hint="Kinh tế tuần hoàn"
      hintTone="accent"
      surface="muted"
      title="5. Chi phí năng lượng ước tính & Doanh thu phụ phẩm"
    >
      <div className="grid gap-3.5 md:grid-cols-3">
        <ReviewInlineMetric
          label="Tiền điện"
          surface="card"
          unit="triệu VNĐ/tháng"
          value={formatReviewNumber(costs.electricityMillionVndPerMonth)}
        />
        <ReviewInlineMetric
          label="Nhiên liệu"
          surface="card"
          unit="triệu VNĐ/tháng"
          value={formatReviewNumber(costs.fuelMillionVndPerMonth)}
        />
        <ReviewInlineMetric
          label="Doanh thu phụ phẩm / cộng sinh"
          surface="card"
          tone="highlight"
          unit="triệu VNĐ/năm"
          value={formatReviewNumber(costs.byproductRevenueMillionVndPerYear)}
        />
      </div>
    </ReviewSubsection>
  );
}

export function ReviewStep1GeneralProduction({
  data,
}: {
  data: ReviewStep1GeneralProductionData;
}) {
  return (
    <>
      <section className="flex flex-col gap-3">
        <ReviewSectionHeading
          hint="Đăng ký kinh doanh & Cơ sở pháp lý"
          title="I. Thông tin chung doanh nghiệp"
        />
        <BusinessDescriptions
          business={data.business}
          reporter={data.reporter}
        />
      </section>

      <section className="flex flex-col gap-3 pt-1">
        <ReviewSectionHeading
          hint="Dữ liệu vận hành & Tiêu thụ tài nguyên"
          title="II. Hoạt động sản xuất & năng lượng"
        />
        <div className="flex flex-col gap-4">
          <SectorAndWorkforce production={data.production} />
          <MaterialsAndCapacity production={data.production} />
          <WaterAndElectricity resources={data.resources} />
          <DirectFuels fuels={data.fuels} />
          <EnergyCosts costs={data.costs} />
        </div>
      </section>
    </>
  );
}
