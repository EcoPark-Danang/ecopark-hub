'use client';

import type { FieldPath, FieldValues } from 'react-hook-form';
import { useFormContext, useFormState } from 'react-hook-form';

import { Input } from '@/components/ui/input';

import {
  ReportFieldError,
  ReportFieldLabel,
  ReportFieldStack,
} from './ReportFormPrimitives';

export function ReportTextField<Values extends FieldValues>({
  name,
  label,
  placeholder,
  required = false,
  help,
  type = 'text',
}: {
  name: FieldPath<Values>;
  label: string;
  placeholder?: string;
  required?: boolean;
  help?: string;
  type?: 'email' | 'tel' | 'text';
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
      <Input
        id={id}
        placeholder={placeholder}
        type={type}
        {...register(name)}
        aria-invalid={Boolean(error)}
      />
      <ReportFieldError
        message={typeof error === 'string' ? error : undefined}
      />
    </ReportFieldStack>
  );
}
