import type { ReactNode } from 'react';

import { Check } from 'lucide-react';

import { cn } from '@/lib/utils';

import type {
  ReviewEmissionSource,
  ReviewPollutant,
  ReviewReductionMeasure,
  ReviewStep6EmissionsData,
} from '../types';
import { EMPTY_VALUE, formatReviewNumber } from '../utils/format';

const UNANSWERED = 'Chưa trả lời';

const SOURCE_LABELS: Record<Exclude<ReviewEmissionSource, 'other'>, string> = {
  boiler: 'Lò hơi',
  fuel_combustion: 'Đốt nhiên liệu',
  coating: 'Sơn/phun phủ',
  chemical: 'Sản xuất hóa chất',
};

const MEASURE_LABELS: Record<
  Exclude<ReviewReductionMeasure, 'other' | 'none'>,
  string
> = {
  energy_saving: 'Tiết kiệm năng lượng',
  heat_reuse: 'Tái sử dụng nhiệt',
  renewable_energy: 'Năng lượng tái tạo',
  gas_recovery: 'Thu hồi khí',
};

type TagTone = 'success' | 'danger' | 'neutral';

const TAG_TONES: Record<TagTone, string> = {
  success: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  danger: 'border-red-200 bg-red-50 text-red-700',
  neutral: 'border-slate-300 bg-slate-100 text-slate-700',
};

function Tag({ tone, children }: { tone: TagTone; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded-[4px] border px-2 py-[3px] text-xs font-medium leading-4',
        TAG_TONES[tone],
      )}
    >
      {children}
    </span>
  );
}

function MutedText({ children }: { children: ReactNode }) {
  return <p className="text-xs italic leading-4 text-slate-500">{children}</p>;
}

function SectionCard({
  title,
  description,
  titleAside,
  aside,
  children,
}: {
  title: string;
  description?: string;
  titleAside?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-[4px] border border-slate-200 bg-white">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-b border-slate-200 bg-slate-50/60 px-5 py-3.5">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h3 className="text-sm font-semibold leading-5 text-slate-900">
              {title}
            </h3>
            {titleAside}
          </div>
          {description ? (
            <p className="text-xs leading-4 text-slate-500">{description}</p>
          ) : null}
        </div>
        {aside}
      </header>
      {children}
    </section>
  );
}

function SectionBody({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn('flex flex-col gap-4 px-5 py-5', className)}>
      {children}
    </div>
  );
}

function GroupLabel({ children }: { children: ReactNode }) {
  return (
    <p className="text-xs font-semibold uppercase leading-4 tracking-[0.3px] text-slate-600">
      {children}
    </p>
  );
}

function CheckedItem({ children }: { children: ReactNode }) {
  return (
    <li className="flex items-start gap-2 rounded-[4px] border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-[13px] leading-5 text-slate-800">
      <Check
        aria-hidden="true"
        className="mt-0.5 size-3.5 shrink-0 text-emerald-600"
      />
      <span className="min-w-0 break-words">{children}</span>
    </li>
  );
}

function MetricCard({
  label,
  value,
  unit,
  tone = 'default',
}: {
  label: string;
  value: string;
  unit: string;
  tone?: 'default' | 'highlight';
}) {
  const highlighted = tone === 'highlight';

  return (
    <div
      className={cn(
        'flex flex-col gap-1 rounded-[4px] border p-4',
        highlighted
          ? 'border-emerald-200 bg-emerald-50/60'
          : 'border-slate-200 bg-white',
      )}
    >
      <span
        className={cn(
          'text-xs leading-4',
          highlighted ? 'text-emerald-800' : 'text-slate-500',
        )}
      >
        {label}
      </span>
      <p className="leading-7">
        <span
          className={cn(
            'text-xl font-bold',
            highlighted ? 'text-emerald-700' : 'text-slate-900',
          )}
        >
          {value}
        </span>{' '}
        <span className="text-xs text-slate-500">{unit}</span>
      </p>
    </div>
  );
}

function EmissionSources({
  emission,
}: Pick<ReviewStep6EmissionsData, 'emission'>) {
  const { hasEmission, sources, sourceOther, flowRateNm3PerHour } = emission;

  return (
    <SectionCard
      title="1. Nguồn phát sinh & Quy mô khí thải công nghiệp"
      titleAside={
        hasEmission === null ? null : hasEmission ? (
          <Tag tone="success">Có phát sinh khí thải</Tag>
        ) : (
          <Tag tone="neutral">Không phát sinh khí thải</Tag>
        )
      }
    >
      <SectionBody>
        {hasEmission === null ? (
          <MutedText>{UNANSWERED}</MutedText>
        ) : !hasEmission ? (
          <MutedText>
            Doanh nghiệp không phát sinh khí thải công nghiệp.
          </MutedText>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <GroupLabel>Nguồn phát sinh khí thải thực tế</GroupLabel>
              {sources.length > 0 ? (
                <ul className="grid gap-2.5 md:grid-cols-3">
                  {sources.map((source) => (
                    <CheckedItem key={source}>
                      {source === 'other'
                        ? `Nguồn khác: ${sourceOther ?? EMPTY_VALUE}`
                        : SOURCE_LABELS[source]}
                    </CheckedItem>
                  ))}
                </ul>
              ) : (
                <MutedText>Chưa khai báo nguồn phát sinh</MutedText>
              )}
            </div>
            <div className="md:w-1/3">
              <MetricCard
                label="Ước tính lưu lượng khí thải tổng"
                unit="Nm³/h"
                value={formatReviewNumber(flowRateNm3PerHour)}
              />
            </div>
          </>
        )}
      </SectionBody>
    </SectionCard>
  );
}

function isExceeded({ concentration, standard }: ReviewPollutant) {
  return (
    concentration !== null && standard !== null && concentration > standard
  );
}

function isAssessable({ concentration, standard }: ReviewPollutant) {
  return concentration !== null && standard !== null;
}

const TH =
  'whitespace-nowrap border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-left text-xs font-semibold leading-5 text-slate-700';
const TD = 'border-b border-slate-100 px-4 py-3 text-[13px] leading-5';

function PollutantTable({ pollutants }: { pollutants: ReviewPollutant[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] border-collapse">
        <thead>
          <tr>
            <th className={cn(TH, 'w-14 text-center')} scope="col">
              STT
            </th>
            <th className={TH} scope="col">
              Chỉ tiêu ô nhiễm
            </th>
            <th className={TH} scope="col">
              Nồng độ thực tế (mg/Nm³)
            </th>
          </tr>
        </thead>
        <tbody>
          {pollutants.map((pollutant, index) => {
            const exceeded = isExceeded(pollutant);

            return (
              <tr
                className="last:[&>td]:border-b-0"
                key={`${pollutant.parameter}-${index}`}
              >
                <td className={cn(TD, 'text-center text-slate-500')}>
                  {index + 1}
                </td>
                <td className={cn(TD, 'text-slate-800')}>
                  {pollutant.parameter}
                </td>
                <td
                  className={cn(
                    TD,
                    'font-semibold tabular-nums',
                    exceeded ? 'text-red-600' : 'text-slate-900',
                  )}
                >
                  {formatReviewNumber(pollutant.concentration)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function TreatmentCell({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1 bg-white px-3 py-3">
      <dt className="text-xs leading-4 text-slate-500">{label}</dt>
      <dd className="break-words text-xs font-semibold leading-4 text-slate-900">
        {children}
      </dd>
    </div>
  );
}

function TreatmentSystem({
  treatment,
}: Pick<ReviewStep6EmissionsData, 'treatment'>) {
  const { hasSystem } = treatment;

  return (
    <div className="flex flex-col gap-2">
      <GroupLabel>Hiện trạng hệ thống xử lý khí thải</GroupLabel>
      {hasSystem === null ? (
        <MutedText>{UNANSWERED}</MutedText>
      ) : !hasSystem ? (
        <MutedText>Chưa đầu tư hệ thống xử lý khí thải</MutedText>
      ) : (
        <dl className="grid gap-px overflow-hidden rounded-[4px] border border-slate-200 bg-slate-200 sm:grid-cols-2 lg:grid-cols-4">
          <TreatmentCell label="Tình trạng đầu tư">
            <span className="flex items-center gap-1 text-emerald-700">
              <Check aria-hidden="true" className="size-3.5 shrink-0" />
              Đã đầu tư hệ thống xử lý
            </span>
          </TreatmentCell>
          <TreatmentCell label="Công nghệ áp dụng">
            {treatment.technology ?? EMPTY_VALUE}
          </TreatmentCell>
          <TreatmentCell label="Hiệu suất ước tính">
            <span className="text-emerald-700">
              {treatment.efficiencyPercent === null
                ? EMPTY_VALUE
                : `${formatReviewNumber(treatment.efficiencyPercent)} %`}
            </span>
          </TreatmentCell>
          <TreatmentCell label="Chi phí vận hành">
            {treatment.operatingCostMillionVndPerMonth === null
              ? EMPTY_VALUE
              : `${formatReviewNumber(treatment.operatingCostMillionVndPerMonth)} triệu VNĐ/tháng`}
          </TreatmentCell>
        </dl>
      )}
    </div>
  );
}

function PollutantsAndTreatment({
  pollutants,
  treatment,
}: Pick<ReviewStep6EmissionsData, 'pollutants' | 'treatment'>) {
  const assessable = pollutants.filter(isAssessable);
  const passed = assessable.filter((pollutant) => !isExceeded(pollutant));

  return (
    <SectionCard
      aside={
        <p className="text-xs leading-4 text-slate-400">Đơn vị đo: mg/Nm³</p>
      }
      description="Quy chuẩn đối chiếu: QCVN 19:2009/BTNMT (Cột B)"
      title="2. Thông số ô nhiễm & Hệ thống xử lý khí thải"
      titleAside={
        assessable.length > 0 ? (
          <Tag
            tone={passed.length === assessable.length ? 'success' : 'danger'}
          >
            {passed.length}/{assessable.length} chỉ tiêu đạt chuẩn
          </Tag>
        ) : null
      }
    >
      {pollutants.length > 0 ? (
        <PollutantTable pollutants={pollutants} />
      ) : (
        <div className="px-5 pt-4">
          <MutedText>Chưa khai báo chỉ tiêu ô nhiễm</MutedText>
        </div>
      )}
      <SectionBody className="border-t border-slate-200">
        <TreatmentSystem treatment={treatment} />
      </SectionBody>
    </SectionCard>
  );
}

function GhgAndReduction({
  ghg,
  reduction,
}: Pick<ReviewStep6EmissionsData, 'ghg' | 'reduction'>) {
  const notImplemented = reduction.measures.includes('none');
  const measures = reduction.measures.filter((measure) => measure !== 'none');

  return (
    <SectionCard
      title="3. Kiểm kê khí nhà kính (GHG / CO₂e) & Tiềm năng giảm phát thải"
      titleAside={
        ghg.hasCalculation === null ? null : ghg.hasCalculation ? (
          <Tag tone="success">Đã tính toán phát thải KNK</Tag>
        ) : (
          <Tag tone="neutral">Chưa tính toán phát thải KNK</Tag>
        )
      }
    >
      <SectionBody>
        {ghg.hasCalculation === null ? (
          <MutedText>{UNANSWERED}</MutedText>
        ) : ghg.hasCalculation ? (
          <div className="md:w-1/3">
            <MetricCard
              label="Tổng phát thải KNK ước tính"
              unit="tCO₂e"
              value={formatReviewNumber(ghg.totalTco2e)}
            />
          </div>
        ) : (
          <MutedText>
            Doanh nghiệp chưa tính toán phát thải khí nhà kính.
          </MutedText>
        )}

        <div className="flex flex-col gap-2">
          <GroupLabel>Giải pháp giảm phát thải đã hoặc đang áp dụng</GroupLabel>
          {notImplemented ? (
            <MutedText>Chưa thực hiện giải pháp giảm phát thải</MutedText>
          ) : measures.length > 0 ? (
            <ul className="grid gap-2.5 md:grid-cols-2">
              {measures.map((measure) => (
                <CheckedItem key={measure}>
                  {measure === 'other'
                    ? `Khác: ${reduction.measureOther ?? EMPTY_VALUE}`
                    : MEASURE_LABELS[measure]}
                </CheckedItem>
              ))}
            </ul>
          ) : (
            <MutedText>Chưa khai báo giải pháp</MutedText>
          )}
        </div>

        {notImplemented ? null : (
          <div className="md:w-1/3">
            <MetricCard
              label="Tiềm năng giảm phát thải ước tính"
              tone="highlight"
              unit="%"
              value={formatReviewNumber(reduction.potentialPercent)}
            />
          </div>
        )}
      </SectionBody>
    </SectionCard>
  );
}

export function ReviewStep6Emissions({
  data,
}: {
  data: ReviewStep6EmissionsData;
}) {
  // No industrial emission: only a notice, no section titles or data.
  if (data.emission.hasEmission === false) {
    return (
      <section className="rounded-[4px] border border-slate-200 bg-white px-5 py-5">
        <MutedText>
          Doanh nghiệp không phát sinh khí thải công nghiệp.
        </MutedText>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <EmissionSources emission={data.emission} />
      <PollutantsAndTreatment
        pollutants={data.pollutants}
        treatment={data.treatment}
      />
      <GhgAndReduction ghg={data.ghg} reduction={data.reduction} />
    </div>
  );
}
