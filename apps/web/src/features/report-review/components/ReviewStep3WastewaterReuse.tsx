import type { ReactNode } from 'react';

import { Eye, FileText } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import type {
  ReviewMonitoringFile,
  ReviewPilotReadiness,
  ReviewStep3WastewaterReuseData,
  ReviewWastewaterConnection,
  ReviewWastewaterParameter,
  ReviewWaterQualityType,
  ReviewWaterReuseBarrier,
  ReviewWaterReusePurpose,
} from '../types';
import { EMPTY_VALUE, formatReviewNumber } from '../utils/format';

const UNANSWERED = 'Chưa trả lời';

const CONNECTION_LABELS: Record<ReviewWastewaterConnection, string> = {
  direct_treatment_plant: 'Trực tiếp về trạm XLNT tập trung KCN',
  no_connection: 'Không đấu nối',
  receiving_water: 'Xả thải sau xử lý ra nguồn tiếp nhận',
};

const PURPOSE_LABELS: Record<
  Exclude<ReviewWaterReusePurpose, 'other'>,
  string
> = {
  floor_cleaning: 'Vệ sinh sàn xưởng & rửa bãi',
  landscaping: 'Tưới cây xanh',
  cooling_tower: 'Tháp giải nhiệt tuần hoàn',
  main_production: 'Cấp lại dây chuyền sản xuất chính',
  fire_water: 'Hồ điều hòa & nước cứu hỏa',
};

const QUALITY_PREFIXES: Record<ReviewWaterQualityType, string> = {
  pollutant_parameters: 'Theo thông số kỹ thuật:',
  industry_standard: 'Theo quy chuẩn / tiêu chuẩn:',
  special: 'Yêu cầu đặc thù:',
};

const QUALITY_KEYS = {
  pollutant_parameters: 'pollutantParameters',
  industry_standard: 'industryStandard',
  special: 'special',
} as const satisfies Record<
  ReviewWaterQualityType,
  keyof ReviewStep3WastewaterReuseData['reuse']['quality']
>;

const PILOT_LABELS: Record<ReviewPilotReadiness, string> = {
  ready_now: 'Rất sẵn sàng, có thể bắt đầu ngay',
  support_needed: 'Sẵn sàng nếu có hỗ trợ kỹ thuật & thiết bị',
  considering: 'Đang cân nhắc, cần báo cáo Ban Giám đốc',
  not_ready: 'Chưa sẵn sàng',
};

const BARRIER_LABELS: Record<
  Exclude<ReviewWaterReuseBarrier, 'other'>,
  string
> = {
  investment_cost:
    'Chi phí đầu tư trạm lọc thứ cấp & mạng đường ống tuần hoàn quá cao',
  quality_stability:
    'Chưa bảo đảm độ ổn định chất lượng nước tái chế liên tục 24/7',
  technology: 'Thiếu công nghệ / giải pháp kỹ thuật phù hợp',
};

function withUnit(value: number | null, unit: string) {
  return value === null ? EMPTY_VALUE : `${formatReviewNumber(value)} ${unit}`;
}

function lowerFirst(text: string) {
  return text.charAt(0).toLocaleLowerCase('vi') + text.slice(1);
}

/** Joins labels into one sentence: `A, b, c`. */
function joinAsSentence(labels: string[]) {
  return labels
    .map((label, index) => (index === 0 ? label : lowerFirst(label)))
    .join(', ');
}

/** Splits a trailing `(…)` remark so it can be rendered muted. */
function splitRemark(text: string): [string, string | null] {
  const match = /^(.*\S)\s*(\([^()]*\))$/u.exec(text);

  return match ? [match[1] ?? text, match[2] ?? null] : [text, null];
}

function formatFileSize(bytes: number | null) {
  if (bytes === null) {
    return null;
  }

  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function MutedText({ children }: { children: ReactNode }) {
  return (
    <span className="text-[13px] italic leading-5 text-slate-500">
      {children}
    </span>
  );
}

function Section({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h3 className="text-sm font-semibold leading-5 text-slate-800">
          {title}
        </h3>
        {aside}
      </header>
      {children}
    </section>
  );
}

/** Bordered descriptions grid; 1px gaps over a slate background draw the rules. */
function DescriptionGrid({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-[4px] border border-slate-200">
      <dl className={cn('grid gap-px bg-slate-200', className)}>{children}</dl>
    </div>
  );
}

function DescriptionItem({
  label,
  valueClassName,
  children,
}: {
  label: string;
  valueClassName?: string;
  children: ReactNode;
}) {
  return (
    <>
      <dt className="bg-slate-50 px-4 py-3 text-[13px] leading-5 text-slate-500">
        {label}
      </dt>
      <dd
        className={cn(
          'min-w-0 break-words bg-white px-4 py-3 text-[13px] leading-5 text-slate-800',
          valueClassName,
        )}
      >
        {children}
      </dd>
    </>
  );
}

function FlowAndTreatment({
  data,
}: {
  data: Pick<
    ReviewStep3WastewaterReuseData,
    'monitoringPeriodLabel' | 'wastewater' | 'stageAllocations' | 'treatment'
  >;
}) {
  const { wastewater, stageAllocations, treatment } = data;
  const systems = treatment.systems
    .map(
      (system) =>
        `${system.name}: ${formatReviewNumber(system.capacityM3PerDay)}`,
    )
    .join(', ');

  return (
    <Section
      aside={
        data.monitoringPeriodLabel ? (
          <p className="text-xs leading-4 text-slate-500">
            Dữ liệu cập nhật theo hồ sơ quan trắc {data.monitoringPeriodLabel}
          </p>
        ) : null
      }
      title="Lưu lượng & hệ thống xử lý"
    >
      <DescriptionGrid className="grid-cols-[minmax(8rem,2fr)_minmax(0,3fr)] md:grid-cols-[minmax(9rem,1fr)_minmax(0,2fr)_minmax(9rem,1fr)_minmax(0,2fr)]">
        <DescriptionItem label="Lưu lượng nước thải phát sinh">
          <div className="flex flex-col gap-2">
            <span className="text-base font-semibold leading-6 text-slate-900">
              {withUnit(wastewater.flowM3PerDay, 'm³/ngày')}
            </span>
            {stageAllocations.length > 0 ? (
              <ul
                aria-label="Phân bổ theo công đoạn"
                className="flex flex-wrap gap-2"
              >
                {stageAllocations.map((stage, index) => (
                  <li
                    className="rounded-[4px] border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs leading-5 text-slate-600"
                    key={`${stage.stageName}-${index}`}
                  >
                    {stage.stageName}:{' '}
                    <span className="font-semibold text-slate-800">
                      {stage.percentage === null
                        ? EMPTY_VALUE
                        : `${formatReviewNumber(stage.percentage)}%`}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </DescriptionItem>
        <DescriptionItem label="Tổng công suất HTXL tại chỗ">
          <div className="flex flex-col gap-2">
            <span className="text-base font-semibold leading-6 text-slate-900">
              {withUnit(treatment.totalCapacityM3PerDay, 'm³/ngày đêm')}
            </span>
            {systems ? (
              <span className="text-xs leading-5 text-slate-500">
                ({systems})
              </span>
            ) : null}
          </div>
        </DescriptionItem>
        <DescriptionItem label="Chi phí vận hành trung bình">
          <span className="text-base font-semibold leading-6 text-slate-900">
            {wastewater.operatingCost ?? EMPTY_VALUE}
          </span>
        </DescriptionItem>
        <DescriptionItem label="Hiện trạng đấu nối & xả thải">
          {wastewater.connectionMode ? (
            CONNECTION_LABELS[wastewater.connectionMode]
          ) : (
            <MutedText>{UNANSWERED}</MutedText>
          )}
        </DescriptionItem>
      </DescriptionGrid>
    </Section>
  );
}

const TH =
  'whitespace-nowrap border-b border-slate-200 bg-slate-50 px-4 py-3 text-left text-[13px] font-semibold leading-5 text-slate-700';
const TD = 'border-b border-slate-100 px-4 py-3 text-[13px] leading-5';

function PollutantTable({
  pollutants,
}: {
  pollutants: ReviewWastewaterParameter[];
}) {
  if (pollutants.length === 0) {
    return (
      <p className="rounded-[4px] border border-slate-200 px-4 py-3">
        <MutedText>Chưa khai báo chỉ tiêu chất lượng nước thải</MutedText>
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-[4px] border border-slate-200">
      <table className="w-full min-w-[720px] table-fixed border-collapse">
        <thead>
          <tr>
            <th className={TH} scope="col">
              Thông số
            </th>
            <th className={TH} scope="col">
              Đơn vị
            </th>
            <th className={TH} scope="col">
              Dòng vào
            </th>
            <th className={TH} scope="col">
              Sau xử lý
            </th>
          </tr>
        </thead>
        <tbody>
          {pollutants.map((pollutant, index) => (
            <tr
              className="last:[&>td]:border-b-0 last:[&>th]:border-b-0"
              key={`${pollutant.parameter}-${index}`}
            >
              <th
                className={cn(TD, 'text-left font-normal text-slate-900')}
                scope="row"
              >
                {pollutant.parameter}
              </th>
              <td className={cn(TD, 'text-slate-500')}>
                {pollutant.unit ?? EMPTY_VALUE}
              </td>
              <td className={cn(TD, 'tabular-nums text-slate-700')}>
                {formatReviewNumber(pollutant.influent)}
              </td>
              <td className={cn(TD, 'tabular-nums text-slate-900')}>
                {formatReviewNumber(pollutant.effluent)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MonitoringFile({ file }: { file: ReviewMonitoringFile }) {
  const size = formatFileSize(file.sizeBytes);

  return (
    <li className="flex flex-wrap items-center justify-between gap-3">
      <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[13px] leading-5 text-slate-700">
        <FileText aria-hidden="true" className="size-5 shrink-0 text-red-600" />
        <span>Hồ sơ quan trắc & kết quả phân tích đính kèm:</span>
        <span className="min-w-0 break-all font-mono text-xs text-slate-800">
          {file.fileName}
        </span>
        {size ? (
          <span className="text-[11px] text-slate-400">({size})</span>
        ) : null}
      </span>
      {file.url ? (
        <Button asChild size="sm" variant="outline">
          <a href={file.url} rel="noreferrer" target="_blank">
            <Eye aria-hidden="true" />
            Xem tệp đính kèm
          </a>
        </Button>
      ) : (
        <Button disabled size="sm" type="button" variant="outline">
          <Eye aria-hidden="true" />
          Xem tệp đính kèm
        </Button>
      )}
    </li>
  );
}

function WastewaterQuality({
  pollutants,
  monitoringFiles,
}: Pick<ReviewStep3WastewaterReuseData, 'pollutants' | 'monitoringFiles'>) {
  return (
    <Section title="Chất lượng nước thải">
      <PollutantTable pollutants={pollutants} />
      <div className="rounded-[4px] border border-slate-200 bg-slate-50 px-4 py-3">
        {monitoringFiles.length > 0 ? (
          <ul className="flex flex-col gap-3">
            {monitoringFiles.map((file) => (
              <MonitoringFile file={file} key={file.id} />
            ))}
          </ul>
        ) : (
          <MutedText>Chưa đính kèm hồ sơ quan trắc</MutedText>
        )}
      </div>
    </Section>
  );
}

function QualityRequirement({
  reuse,
}: Pick<ReviewStep3WastewaterReuseData, 'reuse'>) {
  const lines = reuse.qualityTypes.map((type) => ({
    type,
    text: reuse.quality[QUALITY_KEYS[type]],
  }));

  if (lines.length === 0) {
    return <MutedText>{UNANSWERED}</MutedText>;
  }

  return (
    <ul className="flex flex-col gap-1">
      {lines.map(({ type, text }) => {
        const [main, remark] = splitRemark(text ?? EMPTY_VALUE);

        return (
          <li key={type}>
            <span className="font-semibold text-slate-900">
              {QUALITY_PREFIXES[type]}
            </span>{' '}
            {main}
            {remark ? <span className="text-slate-500"> {remark}</span> : null}
          </li>
        );
      })}
    </ul>
  );
}

function ReusePotential({
  reuse,
}: Pick<ReviewStep3WastewaterReuseData, 'reuse'>) {
  const purposes = reuse.purposes.map((purpose) =>
    purpose === 'other'
      ? `Khác: ${reuse.purposeOther ?? EMPTY_VALUE}`
      : PURPOSE_LABELS[purpose],
  );
  const barriers = reuse.barriers.map((barrier) =>
    barrier === 'other'
      ? `Khác: ${reuse.barrierOther ?? EMPTY_VALUE}`
      : BARRIER_LABELS[barrier],
  );
  const wideValue = 'md:col-span-3 lg:col-span-7';

  return (
    <Section title="Tiềm năng tái sử dụng">
      <DescriptionGrid className="grid-cols-[minmax(8rem,2fr)_minmax(0,3fr)] md:grid-cols-4 lg:grid-cols-8">
        <DescriptionItem label="Lượng muốn tái sử dụng">
          <span className="text-base font-semibold leading-6 text-slate-900">
            {withUnit(reuse.desiredVolumeM3PerDay, 'm³/ngày')}
          </span>
        </DescriptionItem>
        <DescriptionItem label="Mục đích">
          {purposes.length > 0 ? (
            joinAsSentence(purposes)
          ) : (
            <MutedText>{UNANSWERED}</MutedText>
          )}
        </DescriptionItem>
        <DescriptionItem label="Giá chấp nhận">
          {reuse.maxCostVndPerM3 === null
            ? EMPTY_VALUE
            : `≤ ${formatReviewNumber(reuse.maxCostVndPerM3)} đồng/m³`}
        </DescriptionItem>
        <DescriptionItem label="Thí điểm">
          {reuse.pilotReadiness ? (
            PILOT_LABELS[reuse.pilotReadiness]
          ) : (
            <MutedText>{UNANSWERED}</MutedText>
          )}
        </DescriptionItem>
        <DescriptionItem
          label="Chất lượng mong muốn"
          valueClassName={wideValue}
        >
          <QualityRequirement reuse={reuse} />
        </DescriptionItem>
        {reuse.pilotReadiness === 'not_ready' ? (
          <DescriptionItem label="Trở ngại" valueClassName={wideValue}>
            {barriers.length > 0 ? (
              <ul className="list-disc space-y-1 pl-4">
                {barriers.map((barrier) => (
                  <li key={barrier}>{barrier}</li>
                ))}
              </ul>
            ) : (
              <MutedText>Không nêu trở ngại</MutedText>
            )}
          </DescriptionItem>
        ) : null}
      </DescriptionGrid>
    </Section>
  );
}

export function ReviewStep3WastewaterReuse({
  data,
}: {
  data: ReviewStep3WastewaterReuseData;
}) {
  return (
    <div className="flex flex-col gap-6">
      <FlowAndTreatment data={data} />
      <WastewaterQuality
        monitoringFiles={data.monitoringFiles}
        pollutants={data.pollutants}
      />
      <ReusePotential reuse={data.reuse} />
    </div>
  );
}
