'use client';

/**
 * TEMPORARY: dev-only panel to preview every shown/hidden branch of step 6.
 * Remove together with its usage in `[step]/page.tsx` once the step is wired
 * to real API data.
 */
import { useState } from 'react';

import { Button } from '@/components/ui/button';

import type { ReviewStep6EmissionsData } from '../types';
import { ReviewStep6Emissions } from './ReviewStep6Emissions';

type Answer = 'yes' | 'no' | 'unanswered';
type ListState = 'sample' | 'empty';
type MeasureState = 'sample' | 'none' | 'empty';

type PreviewState = {
  hasEmission: Answer;
  sources: ListState;
  pollutants: ListState;
  hasSystem: Answer;
  hasCalculation: Answer;
  measures: MeasureState;
};

const INITIAL_STATE: PreviewState = {
  hasEmission: 'yes',
  sources: 'sample',
  pollutants: 'sample',
  hasSystem: 'yes',
  hasCalculation: 'yes',
  measures: 'sample',
};

const ANSWER_OPTIONS = [
  { value: 'yes', label: 'Có' },
  { value: 'no', label: 'Không' },
  { value: 'unanswered', label: 'Chưa trả lời' },
] as const;

const LIST_OPTIONS = [
  { value: 'sample', label: 'Có dữ liệu' },
  { value: 'empty', label: 'Rỗng' },
] as const;

const MEASURE_OPTIONS = [
  { value: 'sample', label: 'Có giải pháp' },
  { value: 'none', label: 'Chưa thực hiện' },
  { value: 'empty', label: 'Rỗng' },
] as const;

function toBoolean(answer: Answer): boolean | null {
  return answer === 'unanswered' ? null : answer === 'yes';
}

function applyPreview(
  data: ReviewStep6EmissionsData,
  state: PreviewState,
): ReviewStep6EmissionsData {
  return {
    emission: {
      ...data.emission,
      hasEmission: toBoolean(state.hasEmission),
      sources: state.sources === 'empty' ? [] : data.emission.sources,
    },
    pollutants: state.pollutants === 'empty' ? [] : data.pollutants,
    treatment: { ...data.treatment, hasSystem: toBoolean(state.hasSystem) },
    ghg: { ...data.ghg, hasCalculation: toBoolean(state.hasCalculation) },
    reduction: {
      ...data.reduction,
      measures:
        state.measures === 'none'
          ? ['none']
          : state.measures === 'empty'
            ? []
            : data.reduction.measures,
    },
  };
}

function OptionGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[11px] font-semibold leading-4 text-slate-600">
        {label}
      </span>
      <div className="flex flex-wrap gap-1" role="group" aria-label={label}>
        {options.map((option) => (
          <Button
            aria-pressed={option.value === value}
            key={option.value}
            onClick={() => onChange(option.value)}
            size="xs"
            type="button"
            variant={option.value === value ? 'default' : 'outline'}
          >
            {option.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

export function ReviewStep6EmissionsPreview({
  data,
}: {
  data: ReviewStep6EmissionsData;
}) {
  const [state, setState] = useState<PreviewState>(INITIAL_STATE);

  function update<K extends keyof PreviewState>(
    key: K,
    value: PreviewState[K],
  ) {
    setState((previous) => ({ ...previous, [key]: value }));
  }

  return (
    <div className="flex flex-col gap-5">
      <aside className="flex flex-col gap-3 rounded-[4px] border border-dashed border-amber-300 bg-amber-50/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold leading-4 text-amber-800">
            [Tạm thời] Xem trước trạng thái ẩn / hiện của bước 6
          </p>
          <Button
            onClick={() => setState(INITIAL_STATE)}
            size="xs"
            type="button"
            variant="ghost"
          >
            Đặt lại
          </Button>
        </div>
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
          <OptionGroup
            label="I. Phát sinh khí thải"
            onChange={(value) => update('hasEmission', value)}
            options={ANSWER_OPTIONS}
            value={state.hasEmission}
          />
          <OptionGroup
            label="I. Nguồn phát sinh"
            onChange={(value) => update('sources', value)}
            options={LIST_OPTIONS}
            value={state.sources}
          />
          <OptionGroup
            label="II. Bảng chỉ tiêu ô nhiễm"
            onChange={(value) => update('pollutants', value)}
            options={LIST_OPTIONS}
            value={state.pollutants}
          />
          <OptionGroup
            label="II. Hệ thống xử lý"
            onChange={(value) => update('hasSystem', value)}
            options={ANSWER_OPTIONS}
            value={state.hasSystem}
          />
          <OptionGroup
            label="III. Tính toán phát thải KNK"
            onChange={(value) => update('hasCalculation', value)}
            options={ANSWER_OPTIONS}
            value={state.hasCalculation}
          />
          <OptionGroup
            label="III. Giải pháp giảm phát thải"
            onChange={(value) => update('measures', value)}
            options={MEASURE_OPTIONS}
            value={state.measures}
          />
        </div>
      </aside>

      <ReviewStep6Emissions data={applyPreview(data, state)} />
    </div>
  );
}
