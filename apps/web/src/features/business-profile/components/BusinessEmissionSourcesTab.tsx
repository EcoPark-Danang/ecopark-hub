import type { Route } from 'next';
import Link from 'next/link';

import { ArrowRight, Droplets, Trash2, Wind } from 'lucide-react';

import {
  type EmissionsSection,
  ORDINARY_WASTE_GROUP_KEYS,
  type SolidWasteRow,
  type SolidWasteSection,
  type WastewaterReuseSection,
} from '@ecopark-hub/api-contract';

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

import type { BusinessInformationData } from '../types';
import {
  AIR_EMISSION_SOURCE_LABELS,
  DISCHARGE_MODE_LABELS,
  EMISSION_REDUCTION_MEASURE_LABELS,
  EMPTY_INFO_VALUE,
  ORDINARY_WASTE_GROUP_LABELS,
  REUSE_PURPOSE_LABELS,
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

function SectionNotDeclared({ label }: { label: string }) {
  return (
    <p className="rounded-lg border border-dashed bg-muted/20 px-4 py-3 text-sm text-muted-foreground">
      Chưa có dữ liệu {label} trong kỳ báo cáo tham chiếu.
    </p>
  );
}

function DeclaredParametersStrip({
  label,
  parameters,
}: {
  label: string;
  parameters: readonly string[];
}) {
  const uniqueParameters = Array.from(
    new Set(
      parameters
        .map((parameter) => parameter.trim())
        .filter((parameter) => parameter.length > 0),
    ),
  );

  if (uniqueParameters.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-2.5 rounded-lg border bg-muted/20 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1.5">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <div className="flex flex-wrap gap-1.5">
          {uniqueParameters.map((parameter) => (
            <Badge key={parameter} variant="outline">
              {parameter}
            </Badge>
          ))}
        </div>
      </div>
      <Button asChild className="shrink-0" size="sm" variant="ghost">
        <Link href={'/doanh-nghiep/quan-trac' as Route}>
          Xem kết quả quan trắc
          <ArrowRight aria-hidden="true" className="size-3.5" />
        </Link>
      </Button>
    </div>
  );
}

function WastewaterSectionCard({
  wastewater,
}: {
  wastewater: WastewaterReuseSection | null;
}) {
  if (!wastewater) {
    return (
      <InfoSectionCard
        title="1. Nguồn thải nước thải"
        description="Lưu lượng phát sinh, công đoạn phát sinh và hệ thống xử lý nước thải."
        icon={<Droplets aria-hidden="true" className="size-4 text-sky-600" />}
      >
        <SectionNotDeclared label="nước thải (Bước 3)" />
      </InfoSectionCard>
    );
  }

  const reusePurposes = wastewater.reusePurposes.map((code) =>
    code === 'other'
      ? `Khác: ${nonEmptyText(wastewater.reusePurposeOther) ?? EMPTY_INFO_VALUE}`
      : REUSE_PURPOSE_LABELS[code],
  );

  return (
    <InfoSectionCard
      title="1. Nguồn thải nước thải"
      description="Tổng hợp từ Bước 3 — Lưu lượng, phân bổ công đoạn, hệ thống xử lý và tái sử dụng nước thải."
      icon={<Droplets aria-hidden="true" className="size-4 text-sky-600" />}
      action={
        wastewater.dischargeMode ? (
          <Badge variant="outline">
            {DISCHARGE_MODE_LABELS[wastewater.dischargeMode]}
          </Badge>
        ) : null
      }
    >
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <MetricTile
            label="Lưu lượng phát sinh"
            tone="highlight"
            unit="m³/ngày"
            value={formatInfoNumber(wastewater.wastewaterFlow)}
          />
          <MetricTile
            label="Tổng công suất HTXL tại chỗ"
            unit="m³/ngày đêm"
            value={formatInfoNumber(wastewater.treatmentCapacity)}
          />
          <MetricTile
            label="Nhu cầu tái sử dụng"
            unit={wastewater.reuseDemand === 'yes' ? 'm³/ngày' : undefined}
            value={
              wastewater.reuseDemand === 'yes'
                ? formatInfoNumber(wastewater.reuseVolume)
                : wastewater.reuseDemand === 'no'
                  ? 'Không có'
                  : EMPTY_INFO_VALUE
            }
          />
          <MetricTile
            label="Chi phí vận hành HTXL"
            value={nonEmptyText(wastewater.operatingCost) ?? EMPTY_INFO_VALUE}
          />
        </div>

        {wastewater.processRows.length > 0 ? (
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Phân bổ nguồn phát sinh theo công đoạn
            </h4>
            <div className="flex flex-wrap gap-2">
              {wastewater.processRows.map((row, index) => (
                <Badge
                  className="gap-1.5 px-2.5 py-1 text-xs font-normal"
                  key={`${row.stage}-${index}`}
                  variant="secondary"
                >
                  <span>{row.stage}:</span>
                  <span className="font-semibold tabular-nums">
                    {formatInfoNumber(row.percentage)}%
                  </span>
                </Badge>
              ))}
            </div>
          </div>
        ) : null}

        {wastewater.treatmentSystems.length > 0 ? (
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Hệ thống xử lý nước thải tại chỗ
            </h4>
            <div className="flex flex-wrap gap-2">
              {wastewater.treatmentSystems.map((system, index) => (
                <Badge
                  className="gap-1.5 px-2.5 py-1 text-xs font-normal"
                  key={`${system.name}-${index}`}
                  variant="outline"
                >
                  <span>{system.name}</span>
                  <span className="font-semibold tabular-nums text-foreground">
                    {formatInfoWithUnit(system.capacity, 'm³/ngày')}
                  </span>
                </Badge>
              ))}
            </div>
          </div>
        ) : null}

        {wastewater.reuseDemand === 'yes' && reusePurposes.length > 0 ? (
          <dl>
            <InfoField
              label="Mục đích tái sử dụng nước thải"
              value={reusePurposes.join(', ')}
            />
          </dl>
        ) : null}

        <DeclaredParametersStrip
          label="Thông số nước thải đang theo dõi"
          parameters={wastewater.pollutants.map((item) => item.parameter)}
        />
      </div>
    </InfoSectionCard>
  );
}

function SolidWasteTable({
  rows,
  showGroup = false,
}: {
  rows: { groupLabel?: string; row: SolidWasteRow }[];
  showGroup?: boolean;
}) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            {showGroup ? <TableHead>Nhóm chất thải</TableHead> : null}
            <TableHead>Loại chất thải phát sinh</TableHead>
            <TableHead className="text-right">Khối lượng (kg/tháng)</TableHead>
            <TableHead>Hình thức quản lý & xử lý</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(({ groupLabel, row }, index) => (
            <TableRow key={`${groupLabel ?? 'hw'}-${row.category}-${index}`}>
              {showGroup ? (
                <TableCell className="text-muted-foreground">
                  {groupLabel}
                </TableCell>
              ) : null}
              <TableCell className="font-medium">{row.category}</TableCell>
              <TableCell className="text-right tabular-nums">
                {formatInfoNumber(row.amount)}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {nonEmptyText(row.handling) ?? EMPTY_INFO_VALUE}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function SolidWasteSectionCard({
  solidWaste,
}: {
  solidWaste: SolidWasteSection | null;
}) {
  if (!solidWaste) {
    return (
      <InfoSectionCard
        title="2. Nguồn thải chất thải rắn (CTR thông thường & CTNH)"
        description="Tổng lượng phát sinh, phân loại dòng chất thải, lưu giữ và thu gom vận chuyển."
        icon={<Trash2 aria-hidden="true" className="size-4 text-amber-600" />}
      >
        <SectionNotDeclared label="chất thải rắn (Bước 4)" />
      </InfoSectionCard>
    );
  }

  const ordinaryRows = ORDINARY_WASTE_GROUP_KEYS.flatMap((groupKey) =>
    (solidWaste.ordinaryGroups[groupKey]?.rows ?? []).map((row) => ({
      groupLabel: ORDINARY_WASTE_GROUP_LABELS[groupKey],
      row,
    })),
  );
  const hazardousRows = solidWaste.hazardousRows.map((row) => ({ row }));

  return (
    <InfoSectionCard
      title="2. Nguồn thải chất thải rắn (CTR thông thường & CTNH)"
      description="Tổng hợp từ Bước 4 — Khối lượng phát sinh trung bình/tháng, dòng chất thải và đơn vị thu gom."
      icon={<Trash2 aria-hidden="true" className="size-4 text-amber-600" />}
    >
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <MetricTile
            label="CTR thông thường"
            unit="tấn/tháng"
            value={formatInfoNumber(solidWaste.ordinaryWaste)}
          />
          <MetricTile
            label="Chất thải rắn nguy hại (CTNH)"
            unit="tấn/tháng"
            value={formatInfoNumber(solidWaste.hazardousWaste)}
          />
          <MetricTile
            label="Phụ phẩm / CTR khác"
            unit="tấn/tháng"
            value={formatInfoNumber(solidWaste.byproductWaste)}
          />
          <MetricTile
            label="Diện tích khu lưu giữ"
            unit="m²"
            value={formatInfoNumber(solidWaste.storageArea)}
          />
        </div>

        {ordinaryRows.length > 0 ? (
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Danh mục CTR thông thường điển hình
            </h4>
            <SolidWasteTable rows={ordinaryRows} showGroup />
          </div>
        ) : null}

        {hazardousRows.length > 0 ? (
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Danh mục CTNH có tiềm năng tái chế / xử lý
            </h4>
            <SolidWasteTable rows={hazardousRows} />
          </div>
        ) : null}

        <Separator />

        <dl className="grid gap-4 md:grid-cols-2">
          <InfoField
            label="Thu gom & vận chuyển CTR thông thường"
            value={
              solidWaste.ordinaryContract === 'signed'
                ? (nonEmptyText(solidWaste.ordinaryCollector) ??
                  'Đã ký hợp đồng')
                : solidWaste.ordinaryContract === 'not_signed'
                  ? 'Chưa ký hợp đồng thu gom'
                  : EMPTY_INFO_VALUE
            }
            hint={
              solidWaste.ordinaryContract === 'signed' &&
              nonEmptyText(solidWaste.ordinaryFrequency)
                ? `Tần suất: ${solidWaste.ordinaryFrequency}`
                : undefined
            }
          />
          <InfoField
            label="Thu gom & vận chuyển CTNH"
            value={
              solidWaste.hazardousContract === 'signed'
                ? (nonEmptyText(solidWaste.hazardousCollector) ??
                  'Đã ký hợp đồng')
                : solidWaste.hazardousContract === 'not_signed'
                  ? 'Chưa ký hợp đồng thu gom'
                  : EMPTY_INFO_VALUE
            }
            hint={
              solidWaste.hazardousContract === 'signed' &&
              nonEmptyText(solidWaste.hazardousFrequency)
                ? `Tần suất: ${solidWaste.hazardousFrequency}`
                : undefined
            }
          />
        </dl>
      </div>
    </InfoSectionCard>
  );
}

function EmissionsSectionCard({
  emissions,
}: {
  emissions: EmissionsSection | null;
}) {
  if (!emissions) {
    return (
      <InfoSectionCard
        title="3. Nguồn thải khí thải công nghiệp & khí nhà kính (GHG)"
        description="Nguồn phát sinh khí thải, hệ thống xử lý và kiểm kê khí nhà kính."
        icon={<Wind aria-hidden="true" className="size-4 text-emerald-600" />}
      >
        <SectionNotDeclared label="khí thải công nghiệp (Bước 6)" />
      </InfoSectionCard>
    );
  }

  const hasEmission = emissions.hasEmission === 'yes';
  const sourceLabels = emissions.emissionSources.map((code) =>
    code === 'other'
      ? `Nguồn khác: ${nonEmptyText(emissions.otherSource) ?? EMPTY_INFO_VALUE}`
      : AIR_EMISSION_SOURCE_LABELS[code],
  );
  const reductionLabels = emissions.solutions
    .filter((code) => code !== 'none')
    .map((code) =>
      code === 'other'
        ? `Khác: ${nonEmptyText(emissions.otherSolution) ?? EMPTY_INFO_VALUE}`
        : EMISSION_REDUCTION_MEASURE_LABELS[code],
    );

  return (
    <InfoSectionCard
      title="3. Nguồn thải khí thải công nghiệp & khí nhà kính (GHG)"
      description="Tổng hợp từ Bước 6 — Các nguồn phát sinh khí thải, xử lý và giảm phát thải."
      icon={<Wind aria-hidden="true" className="size-4 text-emerald-600" />}
      action={
        emissions.hasEmission ? (
          <Badge
            variant="outline"
            className={
              hasEmission
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                : 'text-muted-foreground'
            }
          >
            {hasEmission ? 'Có phát sinh khí thải' : 'Không phát sinh khí thải'}
          </Badge>
        ) : null
      }
    >
      {emissions.hasEmission === 'no' ? (
        <p className="rounded-lg border bg-muted/20 px-4 py-3 text-sm text-muted-foreground">
          Doanh nghiệp khai báo không phát sinh khí thải công nghiệp.
        </p>
      ) : (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <MetricTile
              label="Tổng lưu lượng khí thải"
              tone="highlight"
              unit="Nm³/giờ"
              value={formatInfoNumber(emissions.totalFlow)}
            />
            <MetricTile
              label="Hiệu suất xử lý ước tính"
              unit="%"
              value={formatInfoNumber(emissions.treatmentEfficiency)}
            />
            <MetricTile
              label="Tổng phát thải KNK (CO₂e)"
              unit={emissions.ghgStatus === 'done' ? 'tCO₂e/năm' : undefined}
              value={
                emissions.ghgStatus === 'done'
                  ? formatInfoNumber(emissions.ghgTotal)
                  : emissions.ghgStatus === 'no'
                    ? 'Chưa tính toán'
                    : EMPTY_INFO_VALUE
              }
            />
            <MetricTile
              label="Tiềm năng giảm phát thải"
              unit="%"
              value={formatInfoNumber(emissions.reductionPotential)}
            />
          </div>

          <dl className="grid gap-4 md:grid-cols-2">
            <InfoField
              label="Nguồn phát sinh khí thải"
              value={
                sourceLabels.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {sourceLabels.map((label) => (
                      <Badge key={label} variant="secondary">
                        {label}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  EMPTY_INFO_VALUE
                )
              }
            />
            <InfoField
              label="Hệ thống xử lý khí thải"
              value={
                emissions.treatmentStatus === 'has_system'
                  ? (nonEmptyText(emissions.treatmentTechnology) ??
                    'Đã đầu tư hệ thống xử lý')
                  : emissions.treatmentStatus === 'direct'
                    ? 'Chưa đầu tư hệ thống xử lý'
                    : EMPTY_INFO_VALUE
              }
              hint={
                emissions.treatmentStatus === 'has_system' &&
                emissions.treatmentCost !== null
                  ? `Chi phí vận hành: ${formatInfoNumber(emissions.treatmentCost)} triệu VNĐ/tháng`
                  : undefined
              }
            />
            {reductionLabels.length > 0 ? (
              <InfoField
                className="md:col-span-2"
                label="Giải pháp giảm phát thải đang áp dụng"
                value={
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {reductionLabels.map((label) => (
                      <Badge key={label} variant="outline">
                        {label}
                      </Badge>
                    ))}
                  </div>
                }
              />
            ) : null}
          </dl>

          <DeclaredParametersStrip
            label="Chỉ tiêu khí thải đang theo dõi"
            parameters={emissions.pollutants.map((item) => item.parameter)}
          />
        </div>
      )}
    </InfoSectionCard>
  );
}

export function BusinessEmissionSourcesTab({
  data,
}: {
  data: BusinessInformationData;
}) {
  const { wastewater, solidWaste, emissions } = data;
  const hasAnyEmissionData = Boolean(wastewater || solidWaste || emissions);

  if (!hasAnyEmissionData) {
    return (
      <EmptyReportSectionNotice
        title="Chưa có dữ liệu nguồn thải"
        description="Danh mục nguồn thải (nước thải, chất thải rắn và khí thải công nghiệp) sẽ hiển thị sau khi doanh nghiệp hoàn thành các Bước 3, 4 và 6 trong báo cáo môi trường."
      />
    );
  }

  return (
    <div className="space-y-6">
      <WastewaterSectionCard wastewater={wastewater} />
      <SolidWasteSectionCard solidWaste={solidWaste} />
      <EmissionsSectionCard emissions={emissions} />
    </div>
  );
}
