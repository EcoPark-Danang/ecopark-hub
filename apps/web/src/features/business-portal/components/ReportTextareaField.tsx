'use client';

import type { FieldPath, FieldValues } from 'react-hook-form';
import { useFormContext, useFormState } from 'react-hook-form';

import {
  ReportFieldError,
  ReportFieldLabel,
  ReportFieldStack,
} from './ReportFormPrimitives';

export function ReportTextareaField<Values extends FieldValues>({
  name,
  label,
  placeholder,
  required = false,
  help,
}: {
  name: FieldPath<Values>;
  label: string;
  placeholder?: string;
  required?: boolean;
  help?: string;
}) {
  const { register } = useFormContext<Values>();
  const { errors } = useFormState({ name });
  const id = `report-${String(name).replaceAll('.', '-')}`;
  const error = errors[name]?.message;

  return (
    <ReportFieldStack>
      <ReportFieldLabel help={help} htmlFor={id} required={required}>
        {label}
      </ReportFieldLabel>
      <textarea
        className="min-h-20 w-full rounded-md border border-input bg-background px-3.5 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
        id={id}
        placeholder={placeholder}
        rows={2}
        {...register(name)}
        aria-invalid={Boolean(error)}
      />
      <ReportFieldError
        message={typeof error === 'string' ? error : undefined}
      />
    </ReportFieldStack>
  );
}
