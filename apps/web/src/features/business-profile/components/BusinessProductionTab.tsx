import { Banknote, Factory, Flame, Users, Zap } from 'lucide-react';

import { Separator } from '@/components/ui/separator';

import type { BusinessInformationData } from '../types';
import {
  EMPTY_INFO_VALUE,
  formatInfoNumber,
  formatInfoWithUnit,
  nonEmptyText,
} from '../utils/business-information.mapper';
import {
  EmptyReportSectionNotice,
  InfoField,
  InfoSectionCard,
  MetricTile,
} from './BusinessInformationPrimitives';

function isPositive(value: number | null | undefined): boolean {
  return typeof value === 'number' && value > 0;
}

export function BusinessProductionTab({
  data,
}: {
  data: BusinessInformationData;
}) {
  const production = data.generalProduction;

  if (!production) {
    return (
      <EmptyReportSectionNotice
        title="Chưa có dữ liệu sản xuất"
        description="Thông tin lĩnh vực sản xuất, nhân sự, nguyên vật liệu và tiêu thụ năng lượng sẽ hiển thị sau khi doanh nghiệp hoàn thành Bước 1 trong báo cáo môi trường."
      />
    );
  }

  const coalType = nonEmptyText(production.coalType);
  const otherFuelName = nonEmptyText(production.otherFuelName);
  const otherFuelUnit = nonEmptyText(production.otherFuelUnit);
  const environmentalDamageCost = nonEmptyText(
    production.environmentalDamageCost,
  );
  const capacityText =
    production.capacityQuantity !== null
      ? formatInfoWithUnit(production.capacityQuantity, production.capacityUnit)
      : EMPTY_INFO_VALUE;

  return (
    <div className="space-y-6">
      <InfoSectionCard
        title="Lĩnh vực sản xuất, nguyên vật liệu & công suất"
        description="Quy mô sản xuất và định mức trung bình hàng tháng theo báo cáo gần nhất."
        icon={<Factory aria-hidden="true" className="size-4 text-primary" />}
      >
        <div className="space-y-5">
          <dl className="grid gap-4 md:grid-cols-2">
            <InfoField
              className="md:col-span-2"
              label="Lĩnh vực sản xuất chính"
              value={nonEmptyText(production.productionField)}
              valueClassName="whitespace-pre-line"
            />
            <InfoField
              label="Nguyên vật liệu chính (TB/tháng)"
              value={nonEmptyText(production.materials)}
              valueClassName="whitespace-pre-line"
            />
            <InfoField
              label="Công suất thiết kế nhà máy"
              value={capacityText}
              valueClassName="text-base font-semibold tabular-nums"
            />
          </dl>

          <Separator />

          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Users aria-hidden="true" className="size-3.5" />
              <span>Quy mô nhân sự hiện diện thường xuyên</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <MetricTile
                label="Tổng số lao động"
                tone="highlight"
                unit="người"
                value={formatInfoNumber(production.totalEmployees)}
              />
              <MetricTile
                label="Công nhân chính thức"
                unit="người"
                value={formatInfoNumber(production.officialEmployees)}
              />
              <MetricTile
                label="Công nhân thời vụ"
                unit="người"
                value={formatInfoNumber(production.seasonalEmployees)}
              />
              <MetricTile
                label="Lao động khác / nhà thầu"
                unit="người"
                value={formatInfoNumber(production.otherEmployees)}
              />
            </div>
          </div>
        </div>
      </InfoSectionCard>

      <InfoSectionCard
        title="Nước sạch & điện năng sử dụng (TB/tháng)"
        description="Số liệu tiêu thụ tài nguyên và công suất lò hơi phục vụ sản xuất."
        icon={<Zap aria-hidden="true" className="size-4 text-primary" />}
      >
        <div className="space-y-4">
          <dl className="grid gap-4 sm:grid-cols-2">
            <InfoField
              label="Nguồn cấp nước sạch"
              value={nonEmptyText(production.cleanWaterSource)}
            />
          </dl>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <MetricTile
              label="Nước sạch sử dụng"
              unit="m³/tháng"
              value={formatInfoNumber(production.cleanWaterMonthly)}
            />
            <MetricTile
              label="Điện lưới quốc gia (EVN)"
              unit="kWh/tháng"
              value={formatInfoNumber(production.gridElectricityMonthly)}
            />
            <MetricTile
              label="Điện tái tạo tự dùng"
              tone={
                isPositive(production.renewableElectricityMonthly)
                  ? 'highlight'
                  : 'default'
              }
              unit="kWh/tháng"
              value={formatInfoNumber(production.renewableElectricityMonthly)}
            />
            <MetricTile
              label="Công suất lò hơi"
              unit="tấn/giờ"
              value={formatInfoNumber(production.boilerCapacity)}
            />
          </div>
        </div>
      </InfoSectionCard>

      <InfoSectionCard
        title="Nhiên liệu đốt trực tiếp (TB/tháng)"
        description="Các nguồn nhiên liệu phục vụ đốt nhiệt, lò hơi và vận hành thiết bị."
        icon={<Flame aria-hidden="true" className="size-4 text-primary" />}
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <MetricTile
            hint={coalType ? `Loại than: ${coalType}` : undefined}
            label="Than"
            unit="tấn/tháng"
            value={formatInfoNumber(production.coalMonthly)}
          />
          <MetricTile
            label="Sinh khối (Biomass)"
            tone={
              isPositive(production.biomassMonthly) ? 'highlight' : 'default'
            }
            unit="tấn/tháng"
            value={formatInfoNumber(production.biomassMonthly)}
          />
          <MetricTile
            label="Khí LPG / Gas"
            unit="kg/tháng"
            value={formatInfoNumber(production.lpgMonthly)}
          />
          <MetricTile
            label="Dầu DO / FO"
            unit="lít/tháng"
            value={formatInfoNumber(production.dieselMonthly)}
          />
          {otherFuelName || production.otherFuelMonthly !== null ? (
            <MetricTile
              label={
                otherFuelName
                  ? `Nhiên liệu khác: ${otherFuelName}`
                  : 'Nhiên liệu khác'
              }
              unit={otherFuelUnit ? `${otherFuelUnit}/tháng` : '/tháng'}
              value={formatInfoNumber(production.otherFuelMonthly)}
            />
          ) : null}
        </div>
      </InfoSectionCard>

      <InfoSectionCard
        title="Chi phí năng lượng & doanh thu phụ phẩm (ước tính/tháng)"
        description="Chi phí năng lượng và giá trị kinh tế tuần hoàn từ tái chế phụ phẩm."
        icon={<Banknote aria-hidden="true" className="size-4 text-primary" />}
      >
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-3">
            <MetricTile
              label="Chi phí tiền điện"
              unit="VND/tháng"
              value={formatInfoNumber(production.electricityCostMonthly)}
            />
            <MetricTile
              label="Chi phí nhiên liệu đốt"
              unit="VND/tháng"
              value={formatInfoNumber(production.fuelCostMonthly)}
            />
            <MetricTile
              label="Doanh thu phụ phẩm / tái chế"
              tone={
                isPositive(production.recycledRevenueMonthly)
                  ? 'highlight'
                  : 'default'
              }
              unit="VND/tháng"
              value={formatInfoNumber(production.recycledRevenueMonthly)}
            />
          </div>
          {environmentalDamageCost ? (
            <>
              <Separator />
              <dl>
                <InfoField
                  label="Chi phí thiệt hại môi trường (nếu có)"
                  value={environmentalDamageCost}
                />
              </dl>
            </>
          ) : null}
        </div>
      </InfoSectionCard>
    </div>
  );
}
