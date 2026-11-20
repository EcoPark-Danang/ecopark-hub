import type { ReactNode } from 'react';

import {
  Banknote,
  ChartLine,
  Check,
  CircleCheck,
  Leaf,
  Link as LinkIcon,
  type LucideIcon,
  Scale,
  ShieldCheck,
  Wrench,
} from 'lucide-react';

import { cn } from '@/lib/utils';

import type {
  ReviewAttachment,
  ReviewLeadershipInterest,
  ReviewMonitoringFrequency,
  ReviewStep2EnvironmentEcoIndustrialData,
  ReviewSupportNeed,
} from '../types';
import { EMPTY_VALUE, formatReviewDate } from '../utils/format';

const FREQUENCY_LABELS: Record<ReviewMonitoringFrequency, string> = {
  '3m': '1 lần / 3 tháng',
  '6m': '1 lần / 6 tháng',
  '12m': '1 lần / năm',
  other: 'Tần suất đặc thù khác',
};

const INTEREST_LABELS: Record<ReviewLeadershipInterest, string> = {
  high: 'Cao',
  medium: 'Trung bình',
  low: 'Thấp',
};

const SUPPORT_NEEDS: Record<
  ReviewSupportNeed,
  { label: string; icon: LucideIcon }
> = {
  finance: { label: 'Tài chính & Vốn vay ưu đãi (quỹ BVMT)', icon: Banknote },
  technology: { label: 'Hỗ trợ công nghệ & Kỹ thuật RECP', icon: Wrench },
  policy: {
    label: 'Cơ chế & Pháp lý thử nghiệm (chính sách ưu đãi)',
    icon: Scale,
  },
};

const UNANSWERED = 'Chưa trả lời';

type BadgeTone = 'success' | 'warning';

function StatusBadge({
  tone,
  size = 'md',
  children,
}: {
  tone: BadgeTone;
  size?: 'sm' | 'md';
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded-lg border leading-4',
        size === 'sm'
          ? 'px-[7px] py-[3px] text-[10px]'
          : 'px-2 py-[3px] text-[11px] font-medium',
        tone === 'success'
          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
          : 'border-amber-200 bg-amber-50 text-amber-700',
      )}
    >
      {children}
    </span>
  );
}

function SectionHeading({
  icon: Icon,
  title,
  aside,
}: {
  icon: LucideIcon;
  title: string;
  aside?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
      <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase leading-4 tracking-[0.6px] text-slate-700">
        <Icon
          aria-hidden="true"
          className="size-3.5 shrink-0 text-emerald-600"
        />
        {title}
      </h3>
      {aside}
    </div>
  );
}

/** Bordered 6-column grid; 1px gaps over a slate background draw the rules. */
function FieldGrid({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-md border border-slate-200">
      <dl className="grid grid-cols-[minmax(7rem,2fr)_minmax(0,3fr)] gap-px bg-slate-200 md:grid-cols-6">
        {children}
      </dl>
    </div>
  );
}

const VALUE_SPAN = {
  1: 'md:col-span-1',
  2: 'md:col-span-2',
  5: 'md:col-span-5',
} as const;

function Field({
  label,
  span = 2,
  children,
}: {
  label: string;
  span?: keyof typeof VALUE_SPAN;
  children: ReactNode;
}) {
  return (
    <>
      <dt className="bg-slate-50 px-3 py-3 text-xs font-medium leading-4 text-slate-600">
        {label}
      </dt>
      <dd
        className={cn(
          'flex min-w-0 flex-wrap items-center justify-between gap-2 bg-white px-3 py-3 text-xs font-medium leading-4 text-slate-900',
          VALUE_SPAN[span],
        )}
      >
        {children}
      </dd>
    </>
  );
}

function MutedValue({ children }: { children: ReactNode }) {
  return <span className="font-normal italic text-slate-500">{children}</span>;
}

function Hint({ children }: { children: ReactNode }) {
  return (
    <span className="text-[11px] font-normal leading-4 text-slate-400">
      {children}
    </span>
  );
}

function YesNo({
  value,
  emphasize = false,
}: {
  value: boolean | null;
  emphasize?: boolean;
}) {
  if (value === null) {
    return <MutedValue>{UNANSWERED}</MutedValue>;
  }

  return value ? (
    <span className={cn(emphasize && 'font-semibold text-emerald-600')}>
      Có
    </span>
  ) : (
    <span className="text-slate-700">Không</span>
  );
}

function withReference(reference: string | null) {
  return reference ? `Có — ${reference}` : 'Có';
}

function AttachmentLink({ file }: { file: ReviewAttachment }) {
  const content = (
    <>
      <LinkIcon aria-hidden="true" className="size-3 shrink-0" />
      <span className="truncate">{file.name}</span>
    </>
  );
  const className =
    'flex min-w-0 items-center gap-1 text-[11px] font-normal leading-4 text-emerald-700';

  return file.url ? (
    <a
      className={cn(className, 'hover:underline')}
      href={file.url}
      rel="noreferrer"
      target="_blank"
    >
      {content}
    </a>
  ) : (
    <span className={className}>{content}</span>
  );
}

/** Value cell content for a document that is either present (✓) or missing. */
function DocumentValue({
  present,
  reference,
  attachment,
  strong = false,
}: {
  present: boolean | null;
  reference: string | null;
  attachment?: ReviewAttachment | null;
  strong?: boolean;
}) {
  if (present === null) {
    return <MutedValue>{UNANSWERED}</MutedValue>;
  }

  if (!present) {
    return (
      <>
        <MutedValue>Chưa có</MutedValue>
        <StatusBadge size="sm" tone="warning">
          Cần bổ sung
        </StatusBadge>
      </>
    );
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <span className="flex items-center justify-between gap-2">
        <span className={cn(strong && 'font-semibold')}>
          {withReference(reference)}
        </span>
        <Check
          aria-label="Đạt"
          className="size-3.5 shrink-0 text-emerald-500"
        />
      </span>
      {attachment ? <AttachmentLink file={attachment} /> : null}
    </div>
  );
}

function LegalAndManagement({
  legal,
  certifications,
}: Pick<ReviewStep2EnvironmentEcoIndustrialData, 'legal' | 'certifications'>) {
  const answers = [
    legal.hasEia,
    legal.hasEnvPermit,
    certifications.hasIso14001,
    certifications.hasCleanProduction,
  ];
  const passed = answers.filter((answer) => answer === true).length;
  const mostlyPassed = passed >= answers.length - 1;

  return (
    <section className="flex flex-col gap-2.5">
      <SectionHeading
        aside={
          <span
            className={cn(
              'flex items-center gap-1 text-[11px] font-medium leading-4',
              mostlyPassed ? 'text-emerald-600' : 'text-amber-600',
            )}
          >
            <CircleCheck aria-hidden="true" className="size-3" />
            {passed}/{answers.length} chỉ tiêu đạt chuẩn
          </span>
        }
        icon={ShieldCheck}
        title="Phần I: Hồ sơ pháp lý & Hệ thống quản lý môi trường"
      />
      <FieldGrid>
        <Field label="ĐTM / KH BVMT">
          <DocumentValue
            present={legal.hasEia}
            reference={legal.eiaReference}
          />
        </Field>
        <Field label="Giấy phép MT">
          <DocumentValue
            attachment={legal.envPermitFile}
            present={legal.hasEnvPermit}
            reference={legal.envPermitReference}
            strong
          />
        </Field>
        <Field label="ISO 14001">
          {certifications.hasIso14001 === null ? (
            <MutedValue>{UNANSWERED}</MutedValue>
          ) : certifications.hasIso14001 ? (
            <>
              <span className="flex flex-col">
                <span>
                  {certifications.iso14001Year
                    ? `Có (${certifications.iso14001Year})`
                    : 'Có'}
                </span>
                {certifications.iso14001ValidUntil ? (
                  <span className="text-[11px] font-normal text-slate-500">
                    Hiệu lực đến:{' '}
                    {formatReviewDate(certifications.iso14001ValidUntil)}
                  </span>
                ) : null}
              </span>
              <StatusBadge size="sm" tone="success">
                Hiệu lực
              </StatusBadge>
            </>
          ) : (
            <>
              <MutedValue>Chưa áp dụng</MutedValue>
              <StatusBadge size="sm" tone="warning">
                Cần khuyến khích
              </StatusBadge>
            </>
          )}
        </Field>
        <Field label="SX sạch hơn">
          {certifications.hasCleanProduction === null ? (
            <MutedValue>{UNANSWERED}</MutedValue>
          ) : certifications.hasCleanProduction ? (
            <span>Đã triển khai</span>
          ) : (
            <>
              <MutedValue>Chưa áp dụng</MutedValue>
              <StatusBadge size="sm" tone="warning">
                Cần khuyến khích
              </StatusBadge>
            </>
          )}
        </Field>
      </FieldGrid>
    </section>
  );
}

function splitParameters(parameters: string | null): string[] {
  return (parameters ?? '')
    .split(',')
    .map((parameter) => parameter.trim())
    .filter(Boolean);
}

function PeriodicMonitoring({
  monitoring,
}: Pick<ReviewStep2EnvironmentEcoIndustrialData, 'monitoring'>) {
  const parameters = monitoring.isPeriodic
    ? splitParameters(monitoring.parameters)
    : [];

  return (
    <section className="flex flex-col gap-2.5 pt-1">
      <SectionHeading
        aside={
          monitoring.isPeriodic === null ? null : (
            <StatusBadge tone={monitoring.isPeriodic ? 'success' : 'warning'}>
              {monitoring.isPeriodic
                ? 'Có quan trắc định kỳ'
                : 'Chưa quan trắc định kỳ'}
            </StatusBadge>
          )
        }
        icon={ChartLine}
        title="Phần II: Quan trắc định kỳ & Dữ liệu kết nối"
      />
      <FieldGrid>
        <Field label="Tần suất">
          {monitoring.isPeriodic === null ? (
            <MutedValue>{UNANSWERED}</MutedValue>
          ) : monitoring.isPeriodic ? (
            <span>
              {monitoring.frequency
                ? FREQUENCY_LABELS[monitoring.frequency]
                : EMPTY_VALUE}
            </span>
          ) : (
            <MutedValue>Không thực hiện</MutedValue>
          )}
        </Field>
        <Field label="Kết nối dữ liệu KCN">
          <YesNo value={monitoring.connectedToZone} />
          {monitoring.connectionNote ? (
            <Hint>({monitoring.connectionNote})</Hint>
          ) : null}
        </Field>
        <Field label="Thông số" span={5}>
          <div className="flex flex-wrap items-center gap-1.5">
            {parameters.length > 0 ? (
              <ul aria-label="Thông số quan trắc" className="contents">
                {parameters.map((parameter) => (
                  <li
                    className="rounded-lg border border-slate-200 bg-slate-100 px-2 py-[3px] font-mono text-xs font-normal leading-4 text-slate-700"
                    key={parameter}
                  >
                    {parameter}
                  </li>
                ))}
              </ul>
            ) : (
              <span className="text-slate-500">{EMPTY_VALUE}</span>
            )}
            {parameters.length > 0 && monitoring.parametersNote ? (
              <span className="pl-2">
                <Hint>({monitoring.parametersNote})</Hint>
              </span>
            ) : null}
          </div>
        </Field>
      </FieldGrid>
    </section>
  );
}

function readinessBadge({
  willingToJoin,
  supportNeeds,
}: ReviewStep2EnvironmentEcoIndustrialData['readiness']): {
  tone: BadgeTone;
  label: string;
} | null {
  if (willingToJoin === null) {
    return null;
  }

  if (!willingToJoin) {
    return { tone: 'warning', label: 'Chưa sẵn sàng chuyển đổi' };
  }

  return supportNeeds.length > 0
    ? { tone: 'success', label: 'Ưu tiên hỗ trợ chuyển đổi' }
    : { tone: 'success', label: 'Sẵn sàng chuyển đổi' };
}

function EcoIndustrialReadiness({
  ecoAwareness,
  readiness,
}: Pick<
  ReviewStep2EnvironmentEcoIndustrialData,
  'ecoAwareness' | 'readiness'
>) {
  const badge = readinessBadge(readiness);

  return (
    <section className="flex flex-col gap-2.5 pt-1">
      <SectionHeading
        aside={
          badge ? (
            <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
          ) : null
        }
        icon={Leaf}
        title="Phần III: Sẵn sàng chuyển đổi KCN sinh thái (EIP)"
      />
      <FieldGrid>
        <Field label="Biết mô hình" span={1}>
          <YesNo value={ecoAwareness.knowsEcoIndustrialPark} />
        </Field>
        <Field label="Mức quan tâm" span={1}>
          {ecoAwareness.leadershipInterest ? (
            <span>{INTEREST_LABELS[ecoAwareness.leadershipInterest]}</span>
          ) : (
            <MutedValue>{UNANSWERED}</MutedValue>
          )}
        </Field>
        <Field label="Sẵn sàng tham gia" span={1}>
          <YesNo emphasize value={readiness.willingToJoin} />
        </Field>
        {readiness.willingToJoin === false ? (
          <Field label="Lý do chưa tham gia" span={5}>
            {readiness.reasonNotWilling ? (
              <span className="font-normal text-slate-700">
                {readiness.reasonNotWilling}
              </span>
            ) : (
              <MutedValue>Không nêu lý do</MutedValue>
            )}
          </Field>
        ) : (
          <Field label="Cần hỗ trợ" span={5}>
            {readiness.supportNeeds.length > 0 ? (
              <ul className="flex flex-wrap gap-2">
                {readiness.supportNeeds.map((need) => {
                  const { label, icon: Icon } = SUPPORT_NEEDS[need];

                  return (
                    <li
                      className="flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50/50 px-2.5 py-[5px] text-xs font-medium leading-4 text-emerald-800"
                      key={need}
                    >
                      <Icon
                        aria-hidden="true"
                        className="size-3.5 shrink-0 text-emerald-600"
                      />
                      {label}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <MutedValue>Không yêu cầu hỗ trợ</MutedValue>
            )}
          </Field>
        )}
      </FieldGrid>
    </section>
  );
}

export function ReviewStep2EnvironmentEcoIndustrial({
  data,
}: {
  data: ReviewStep2EnvironmentEcoIndustrialData;
}) {
  return (
    <>
      <LegalAndManagement
        certifications={data.certifications}
        legal={data.legal}
      />
      <PeriodicMonitoring monitoring={data.monitoring} />
      <EcoIndustrialReadiness
        ecoAwareness={data.ecoAwareness}
        readiness={data.readiness}
      />
    </>
  );
}
