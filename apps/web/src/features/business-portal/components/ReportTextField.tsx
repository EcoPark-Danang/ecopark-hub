'use client';

import type { FieldPath, FieldValues } from 'react-hook-form';
import { useFormContext, useFormState } from 'react-hook-form';

import { Input } from '@/components/ui/input';

import {
  ReportFieldError,
  ReportFieldLabel,
  ReportFieldStack,
  ReportUnitInput,
} from './ReportFormPrimitives';

export function ReportTextField<Values extends FieldValues>({
  name,
  label,
  placeholder,
  required = false,
  help,
  readOnly = false,
  type = 'text',
  unit,
}: {
  name: FieldPath<Values>;
  label: string;
  placeholder?: string;
  required?: boolean;
  help?: string;
  readOnly?: boolean;
  type?: 'email' | 'tel' | 'text';
  unit?: string;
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
      {unit ? (
        <ReportUnitInput
          id={id}
          placeholder={placeholder}
          type={type}
          readOnly={readOnly}
          unit={unit}
          {...register(name)}
          aria-invalid={Boolean(error)}
        />
      ) : (
        <Input
          id={id}
          placeholder={placeholder}
          type={type}
          readOnly={readOnly}
          {...register(name)}
          aria-invalid={Boolean(error)}
        />
      )}
      <ReportFieldError
        message={typeof error === 'string' ? error : undefined}
      />
    </ReportFieldStack>
  );
}
