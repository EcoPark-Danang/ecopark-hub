'use client';

import type { FieldPath, FieldValues } from 'react-hook-form';
import { useFormContext, useFormState } from 'react-hook-form';

import {
  ReportFieldError,
  ReportFieldLabel,
  ReportFieldStack,
  ReportUnitInput,
} from './ReportFormPrimitives';

export function ReportNumberField<Values extends FieldValues>({
  name,
  label,
  unit,
  placeholder = '0',
  required = false,
  help,
  inputClassName,
  step,
}: {
  name: FieldPath<Values>;
  label: string;
  unit: string;
  placeholder?: string;
  required?: boolean;
  help?: string;
  inputClassName?: string;
  /** HTML step; omit for whole numbers, e.g. "0.01" to allow 2 decimals. */
  step?: string | undefined;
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
      <ReportUnitInput
        containerClassName={inputClassName}
        id={id}
        placeholder={placeholder}
        step={step}
        type="number"
        unit={unit}
        {...register(name, {
          setValueAs: (value: string) =>
            value === '' ? undefined : Number(value),
        })}
        aria-invalid={Boolean(error)}
      />
      <ReportFieldError
        message={typeof error === 'string' ? error : undefined}
      />
    </ReportFieldStack>
  );
}
