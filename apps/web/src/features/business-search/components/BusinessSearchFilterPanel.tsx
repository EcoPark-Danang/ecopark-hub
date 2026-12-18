'use client';

import { useId, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';

import { cn } from 'cn';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import {
  BUSINESS_KIND_OPTIONS,
  PERIOD_TYPE_LABELS,
  REPORT_YEAR_OPTIONS,
  SEARCH_STATUS_OPTIONS,
  THRESHOLD_UNIT_LABELS,
  WASTE_SOURCE_OPTIONS,
} from '../constants';
import { normalizeSearchText } from '../filtering';
import type {
  BusinessSearchFilters,
  PeriodType,
  SearchReportStatus,
  ThresholdUnit,
} from '../types';

type BusinessSearchFilterPanelProps = {
  filters: BusinessSearchFilters;
  zoneOptions: readonly string[];
  industryOptions: readonly string[];
  statusCounts: Record<SearchReportStatus, number>;
  onChange: (next: BusinessSearchFilters) => void;
  onReset: () => void;
  onSubmit: () => void;
};

function toggle<T>(values: readonly T[], value: T) {
  return values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value];
}

function FilterGroup({
  label,
  labelId,
  children,
}: {
  label: string;
  labelId?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-semibold text-foreground" id={labelId}>
        {label}
      </p>
      {children}
    </div>
  );
}

type SegmentOption<T extends string> = { value: T; label: string };

function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  size = 'default',
  className,
}: {
  label: string;
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: 'default' | 'sm';
  className?: string;
}) {
  return (
    <div
      aria-label={label}
      className={cn(
        'flex overflow-hidden rounded-md border bg-background p-px',
        className,
      )}
      role="group"
    >
      {options.map((option, index) => {
        const isActive = option.value === value;
        return (
          <button
            aria-pressed={isActive}
            className={cn(
              'flex flex-1 items-center justify-center text-center transition-colors focus-visible:relative focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
              size === 'sm'
                ? 'px-2.5 py-1 text-xs font-medium'
                : 'min-h-[52px] px-2 py-1.5 text-sm',
              index < options.length - 1 && 'border-r',
              isActive
                ? size === 'sm'
                  ? 'bg-emerald-600/10 text-[#006948] dark:text-emerald-300'
                  : 'bg-card font-semibold text-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
            key={option.value}
            onClick={() => onChange(option.value)}
            type="button"
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function FilterChip({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <span className="inline-flex items-center gap-1 rounded border border-emerald-600/30 bg-emerald-600/10 px-2 py-0.5 text-xs font-medium text-[#006948] dark:text-emerald-300">
      {label}
      <button
        aria-label={`Xóa ${label}`}
        className="leading-none hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        onClick={onRemove}
        type="button"
      >
        ×
      </button>
    </span>
  );
}

function CheckboxRow({
  label,
  checked,
  onToggle,
  count,
}: {
  label: string;
  checked: boolean;
  onToggle: () => void;
  count?: number;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 text-sm text-foreground">
      <span className="flex items-center gap-2.5">
        <input
          checked={checked}
          className="size-4 cursor-pointer rounded accent-emerald-600"
          onChange={onToggle}
          type="checkbox"
        />
        {label}
      </span>
      {count === undefined ? null : (
        <span className="text-muted-foreground tabular-nums">{count}</span>
      )}
    </label>
  );
}

function IndustryPicker({
  options,
  selected,
  onAdd,
  labelledBy,
}: {
  options: readonly string[];
  selected: readonly string[];
  onAdd: (industry: string) => void;
  labelledBy: string;
}) {
  const listId = useId();
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const needle = normalizeSearchText(query);
  const matches = options.filter(
    (option) =>
      !selected.includes(option) &&
      normalizeSearchText(option).includes(needle),
  );
  const isExpanded = isOpen && matches.length > 0;

  function add(industry: string) {
    onAdd(industry);
    setQuery('');
  }

  return (
    <div className="relative">
      <Input
        aria-autocomplete="list"
        aria-controls={listId}
        aria-expanded={isExpanded}
        aria-labelledby={labelledBy}
        onBlur={() => setIsOpen(false)}
        onChange={(event) => {
          setQuery(event.target.value);
          setIsOpen(true);
        }}
        onFocus={() => setIsOpen(true)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            const [firstMatch] = matches;
            if (firstMatch) add(firstMatch);
          } else if (event.key === 'Escape') {
            setIsOpen(false);
          }
        }}
        placeholder="Tìm và chọn ngành nghề"
        role="combobox"
        value={query}
      />
      {isExpanded ? (
        <ul
          className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
          id={listId}
          role="listbox"
        >
          {matches.map((option) => (
            <li
              aria-selected={false}
              className="cursor-pointer rounded-sm px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground"
              key={option}
              onMouseDown={(event) => {
                // Keep focus in the input so the list does not close first.
                event.preventDefault();
                add(option);
              }}
              role="option"
            >
              {option}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function BusinessSearchFilterPanel({
  filters,
  zoneOptions,
  industryOptions,
  statusCounts,
  onChange,
  onReset,
  onSubmit,
}: BusinessSearchFilterPanelProps) {
  const industryLabelId = useId();
  const thresholdInputId = useId();

  function update(changes: Partial<BusinessSearchFilters>) {
    onChange({ ...filters, ...changes });
  }

  function updateThreshold(
    changes: Partial<BusinessSearchFilters['threshold']>,
  ) {
    update({ threshold: { ...filters.threshold, ...changes } });
  }

  function updateTime(changes: Partial<BusinessSearchFilters['time']>) {
    update({ time: { ...filters.time, ...changes } });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <aside
      aria-label="Bộ lọc"
      // On desktop the panel sticks under the 4rem app topbar and scrolls on
      // its own, keeping the submit actions in view.
      className="flex flex-col border-b bg-card lg:sticky lg:top-16 lg:h-[calc(100svh-4rem)] lg:self-start lg:border-b-0"
    >
      <form className="flex min-h-0 flex-1 flex-col" onSubmit={handleSubmit}>
        <div className="shrink-0 border-b border-border/60 px-6 py-4">
          <h2 className="text-base font-semibold text-foreground">Bộ lọc</h2>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain p-6">
          <FilterGroup label="KCN / phân khu">
            <Select
              onValueChange={(zone) => {
                if (!filters.zones.includes(zone)) {
                  update({ zones: [...filters.zones, zone] });
                }
              }}
              value=""
            >
              <SelectTrigger aria-label="Chọn KCN / phân khu">
                <SelectValue placeholder="Tất cả KCN / phân khu" />
              </SelectTrigger>
              <SelectContent>
                {zoneOptions.map((zone) => (
                  <SelectItem
                    disabled={filters.zones.includes(zone)}
                    key={zone}
                    value={zone}
                  >
                    {zone}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {filters.zones.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {filters.zones.map((zone) => (
                  <FilterChip
                    key={zone}
                    label={zone}
                    onRemove={() =>
                      update({ zones: toggle(filters.zones, zone) })
                    }
                  />
                ))}
              </div>
            ) : null}
          </FilterGroup>

          <FilterGroup label="Ngành nghề" labelId={industryLabelId}>
            <IndustryPicker
              labelledBy={industryLabelId}
              onAdd={(industry) =>
                update({ industries: [...filters.industries, industry] })
              }
              options={industryOptions}
              selected={filters.industries}
            />
            {filters.industries.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {filters.industries.map((industry) => (
                  <FilterChip
                    key={industry}
                    label={industry}
                    onRemove={() =>
                      update({
                        industries: toggle(filters.industries, industry),
                      })
                    }
                  />
                ))}
              </div>
            ) : null}
          </FilterGroup>

          <FilterGroup label="Loại doanh nghiệp">
            <SegmentedControl
              label="Loại doanh nghiệp"
              onChange={(kind) => update({ kind })}
              options={BUSINESS_KIND_OPTIONS}
              value={filters.kind}
            />
          </FilterGroup>

          <FilterGroup label="Loại nguồn thải">
            <div className="flex flex-col gap-2">
              {WASTE_SOURCE_OPTIONS.map((option) => (
                <CheckboxRow
                  checked={filters.wasteSources.includes(option.value)}
                  key={option.value}
                  label={option.label}
                  onToggle={() =>
                    update({
                      wasteSources: toggle(filters.wasteSources, option.value),
                    })
                  }
                />
              ))}
            </div>
            <div className="mt-1 flex flex-col gap-2.5 rounded-lg border bg-background p-3">
              <label
                className="text-xs font-medium text-muted-foreground"
                htmlFor={thresholdInputId}
              >
                Tổng thải của doanh nghiệp
              </label>
              <div className="flex items-center gap-2">
                <SegmentedControl
                  className="shrink-0 bg-card"
                  label="Hướng so sánh tổng thải"
                  onChange={(direction) => updateThreshold({ direction })}
                  options={[
                    { value: 'above', label: 'Trên' },
                    { value: 'below', label: 'Dưới' },
                  ]}
                  size="sm"
                  value={filters.threshold.direction}
                />
                <Input
                  aria-label="Ngưỡng tổng thải"
                  className="h-8 bg-card text-right"
                  id={thresholdInputId}
                  inputMode="decimal"
                  onChange={(event) =>
                    updateThreshold({ value: event.target.value })
                  }
                  placeholder="0"
                  value={filters.threshold.value}
                />
              </div>
              <Select
                onValueChange={(unit) =>
                  updateThreshold({ unit: unit as ThresholdUnit })
                }
                value={filters.threshold.unit}
              >
                <SelectTrigger
                  aria-label="Đơn vị tổng thải"
                  className="h-8 w-fit gap-2 bg-card pr-9"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(THRESHOLD_UNIT_LABELS).map(
                    ([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ),
                  )}
                </SelectContent>
              </Select>
              <p className="text-xs leading-relaxed font-medium text-muted-foreground">
                So với tổng khối lượng kê khai của từng doanh nghiệp trong kỳ đã
                chọn.
              </p>
            </div>
          </FilterGroup>

          <FilterGroup label="Thời gian">
            <SegmentedControl
              className="[&>button]:min-h-0 [&>button]:py-1.5"
              label="Kiểu thời gian"
              onChange={(mode) => updateTime({ mode })}
              options={[
                { value: 'period', label: 'Theo kỳ' },
                { value: 'range', label: 'Khoảng thời gian' },
              ]}
              value={filters.time.mode}
            />
            {filters.time.mode === 'period' ? (
              <div className="flex gap-2">
                <Select
                  onValueChange={(periodType) =>
                    updateTime({ periodType: periodType as PeriodType })
                  }
                  value={filters.time.periodType}
                >
                  <SelectTrigger aria-label="Loại kỳ">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(PERIOD_TYPE_LABELS).map(
                      ([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ),
                    )}
                  </SelectContent>
                </Select>
                <Select
                  onValueChange={(year) => updateTime({ year: Number(year) })}
                  value={String(filters.time.year)}
                >
                  <SelectTrigger aria-label="Năm báo cáo">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {REPORT_YEAR_OPTIONS.map((year) => (
                      <SelectItem key={year} value={String(year)}>
                        {year}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="flex gap-2">
                <Input
                  aria-label="Từ ngày"
                  max={filters.time.to || undefined}
                  onChange={(event) => updateTime({ from: event.target.value })}
                  type="date"
                  value={filters.time.from}
                />
                <Input
                  aria-label="Đến ngày"
                  min={filters.time.from || undefined}
                  onChange={(event) => updateTime({ to: event.target.value })}
                  type="date"
                  value={filters.time.to}
                />
              </div>
            )}
          </FilterGroup>

          <FilterGroup label="Trạng thái báo cáo">
            <div className="flex flex-col gap-2">
              {SEARCH_STATUS_OPTIONS.map((option) => (
                <CheckboxRow
                  checked={filters.statuses.includes(option.value)}
                  count={statusCounts[option.value]}
                  key={option.value}
                  label={option.label}
                  onToggle={() =>
                    update({ statuses: toggle(filters.statuses, option.value) })
                  }
                />
              ))}
            </div>
            <div className="border-t border-border/60 pt-2.5">
              <CheckboxRow
                checked={filters.unreadCommentsOnly}
                label="Chỉ có góp ý mới chưa đọc"
                onToggle={() =>
                  update({ unreadCommentsOnly: !filters.unreadCommentsOnly })
                }
              />
            </div>
          </FilterGroup>
        </div>

        <div className="sticky bottom-0 flex shrink-0 items-center justify-end gap-2.5 border-t bg-card px-6 py-4">
          <Button onClick={onReset} type="button" variant="outline">
            Đặt lại
          </Button>
          <Button
            className="bg-[#006948] text-white hover:bg-[#006948]/90 dark:bg-emerald-600 dark:hover:bg-emerald-600/90"
            type="submit"
          >
            Tìm kiếm
          </Button>
        </div>
      </form>
    </aside>
  );
}
