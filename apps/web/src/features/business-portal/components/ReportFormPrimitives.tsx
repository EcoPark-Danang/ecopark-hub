'use client';

import type { InputHTMLAttributes, ReactNode } from 'react';

import type { Route } from 'next';
import Link from 'next/link';

import { CircleHelp, Info, Upload } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

export function ReportFieldLabel({
  children,
  required = false,
  help,
  htmlFor,
}: {
  children: ReactNode;
  required?: boolean;
  help?: string | undefined;
  htmlFor?: string;
}) {
  return (
    <div className="flex items-center gap-1.5 text-sm">
      {required ? <span className="font-semibold text-rose-500">*</span> : null}
      <Label className="font-medium text-slate-800" htmlFor={htmlFor}>
        {children}
      </Label>
      {help ? (
        <span className="text-slate-400" title={help}>
          <CircleHelp aria-hidden="true" className="size-4" />
        </span>
      ) : null}
    </div>
  );
}

export function ReportFieldError({
  message,
}: {
  message?: string | undefined;
}) {
  return message ? <p className="text-sm text-destructive">{message}</p> : null;
}

export function ReportFieldStack({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn('space-y-2', className)}>{children}</div>;
}

export function ReportSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="border-b border-slate-100 pb-6 last:border-b-0">
      <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-400">
        {title}
      </h2>
      <div className="mx-auto max-w-3xl space-y-4">{children}</div>
    </section>
  );
}

export function ReportSubsection({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-slate-100 pb-2">
        <h2 className="text-sm font-bold text-slate-900">{title}</h2>
        {aside ? (
          <div className="text-xs font-semibold text-emerald-700">{aside}</div>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export function ReportUnitInput({
  unit,
  containerClassName,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  unit: string;
  containerClassName?: string | undefined;
}) {
  return (
    <div className={cn('relative', containerClassName)}>
      <Input {...props} className="pr-24" />
      <span className="absolute inset-y-0 right-0 flex items-center rounded-r-md border-l bg-muted px-3 text-xs text-muted-foreground">
        {unit}
      </span>
    </div>
  );
}

export function ReportRadioGroup({
  label,
  name,
  options,
  value,
  onChange,
  required = false,
  help,
  orientation = 'horizontal',
  renderAddon,
  error,
}: {
  label: string;
  name: string;
  options: readonly { label: string; value: string }[];
  value?: string | undefined;
  onChange: (value: string) => void;
  required?: boolean;
  help?: string;
  orientation?: 'horizontal' | 'vertical';
  /** Rendered below the selected option only. */
  renderAddon?: (optionValue: string) => ReactNode;
  error?: string | undefined;
}) {
  const vertical = orientation === 'vertical';

  return (
    <fieldset className="space-y-2">
      <legend>
        <ReportFieldLabel help={help} required={required}>
          {label}
        </ReportFieldLabel>
      </legend>
      <div
        className={cn(
          'pt-1',
          vertical ? 'flex flex-col gap-2' : 'flex flex-wrap gap-5',
        )}
      >
        {options.map((option) => {
          const checked = value === option.value;
          const addon = checked ? renderAddon?.(option.value) : null;
          return (
            <div className="space-y-2" key={option.value}>
              <label
                className={cn(
                  'inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700 hover:text-emerald-700',
                  vertical &&
                    'w-fit py-1 has-[:checked]:font-medium has-[:checked]:text-emerald-700',
                )}
              >
                <input
                  checked={checked}
                  className="size-4 accent-emerald-600"
                  name={name}
                  onChange={() => onChange(option.value)}
                  type="radio"
                  value={option.value}
                />
                {option.label}
              </label>
              {addon ? <div className="pl-6">{addon}</div> : null}
            </div>
          );
        })}
      </div>
      <ReportFieldError message={error} />
    </fieldset>
  );
}

export function ReportCheckboxGroup({
  label,
  options,
  value,
  onChange,
  help,
  required = false,
  columns = 2,
  renderAddon,
  addonPlacement = 'inline',
  error,
}: {
  label: string;
  options: readonly { label: string; value: string }[];
  value: readonly string[];
  onChange: (value: string[]) => void;
  help?: string;
  required?: boolean;
  columns?: 1 | 2;
  renderAddon?: (optionValue: string) => ReactNode;
  addonPlacement?: 'inline' | 'below';
  error?: string | undefined;
}) {
  const selectedValues = new Set(value);

  return (
    <fieldset className="space-y-2">
      <legend>
        <ReportFieldLabel help={help} required={required}>
          {label}
        </ReportFieldLabel>
      </legend>
      <div
        className={cn(
          'grid gap-x-2.5 gap-y-2 pt-1',
          columns === 2 && 'sm:grid-cols-2',
        )}
      >
        {options.map((option) => {
          const checked = selectedValues.has(option.value);
          const addon = renderAddon?.(option.value);
          const inline = Boolean(addon) && addonPlacement === 'inline';
          return (
            <div
              className={cn(
                'py-1',
                inline ? 'flex items-center gap-2' : 'space-y-2',
              )}
              key={option.value}
            >
              <label
                className={cn(
                  'inline-flex cursor-pointer items-start gap-2 text-sm text-slate-700 hover:text-emerald-700',
                  inline && 'shrink-0',
                )}
              >
                <input
                  checked={checked}
                  className="mt-0.5 size-4 accent-emerald-600"
                  onChange={() =>
                    onChange(
                      checked
                        ? value.filter((item) => item !== option.value)
                        : [...value, option.value],
                    )
                  }
                  type="checkbox"
                />
                <span>{option.label}</span>
              </label>
              {addon && addonPlacement === 'below' ? (
                <div className="pl-6">{addon}</div>
              ) : (
                addon
              )}
            </div>
          );
        })}
      </div>
      <ReportFieldError message={error} />
    </fieldset>
  );
}

export function ReportInfoAlert({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-3 rounded-md border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-900">
      <Info
        aria-hidden="true"
        className="mt-0.5 size-4 shrink-0 text-emerald-600"
      />
      <p className="leading-relaxed">{children}</p>
    </div>
  );
}

export function ReportFilePicker({
  file,
  onFileChange,
  onRemove,
}: {
  file?: File | undefined;
  onFileChange: (file: File | undefined) => void;
  onRemove: () => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border bg-white px-3 py-1.5 text-sm shadow-xs transition hover:border-emerald-600 hover:text-emerald-600">
          <Upload aria-hidden="true" className="size-4" />
          Chọn tệp tải lên
          <input
            accept=".pdf,.doc,.docx,.zip"
            className="sr-only"
            onChange={(event) => onFileChange(event.target.files?.[0])}
            type="file"
          />
        </label>
        <span className="text-xs text-slate-500">
          Định dạng hỗ trợ: PDF, DOC, DOCX, ZIP (Tối đa 25MB)
        </span>
      </div>
      {file ? (
        <div className="flex w-fit items-center gap-2 rounded border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs text-emerald-900">
          <span className="font-medium">{file.name}</span>
          <button
            aria-label={`Xóa tệp ${file.name}`}
            className="text-slate-400 hover:text-red-500"
            onClick={onRemove}
            type="button"
          >
            ×
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function ReportActionBar({
  backHref,
  continueLabel = 'Tiếp tục',
  isPending = false,
  onSaveDraft,
  isSavingDraft = false,
}: {
  backHref?: Route;
  continueLabel?: string;
  isPending?: boolean;
  /** Shows "Lưu nháp"; omitted for completed steps. */
  onSaveDraft?: () => void;
  isSavingDraft?: boolean;
}) {
  const busy = isPending || isSavingDraft;

  return (
    <div className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center">
      {backHref ? (
        <Button
          asChild
          className="w-full sm:w-auto"
          type="button"
          variant="outline"
        >
          <Link href={backHref}>Quay lại</Link>
        </Button>
      ) : null}
      {onSaveDraft ? (
        <Button
          className="w-full sm:w-auto"
          disabled={busy}
          onClick={onSaveDraft}
          type="button"
          variant="outline"
        >
          {isSavingDraft ? 'Đang lưu nháp...' : 'Lưu nháp'}
        </Button>
      ) : null}
      <Button className="w-full sm:w-auto" disabled={busy} type="submit">
        {isPending ? 'Đang lưu...' : continueLabel}
      </Button>
    </div>
  );
}
