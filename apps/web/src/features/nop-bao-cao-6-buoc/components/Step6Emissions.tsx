'use client';

import type { Route } from 'next';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  FormProvider,
  useFieldArray,
  useForm,
  useWatch,
} from 'react-hook-form';

import { Input } from '@/components/ui/input';
import { ReportEmissionsTable } from '@/features/business-portal/components/ReportEmissionsTable';
import {
  ReportActionBar,
  ReportCheckboxGroup,
  ReportRadioGroup,
  ReportSection,
} from '@/features/business-portal/components/ReportFormPrimitives';
import { ReportNumberField } from '@/features/business-portal/components/ReportNumberField';
import { ReportStepForm } from '@/features/business-portal/components/ReportStepLayout';
import { ReportTextField } from '@/features/business-portal/components/ReportTextField';
import {
  type EmissionsReportValues,
  emissionsReportSchema,
} from '@/features/business-portal/schemas/report-step-emissions';

import { useReportActions } from '../hooks/useReportActions';
import { REPORT_STEP_HREFS } from '../report-form-helpers';
import { ReportFormShell } from './ReportFormShell';

const DEFAULT_VALUES: EmissionsReportValues = {
  hasEmission: 'yes',
  emissionSources: ['boiler', 'generator'],
  otherSource: '',
  totalFlow: '32,500',
  pollutants: [
    { parameter: 'Bụi tổng (TSP)', concentration: '68.4', standard: '200' },
    {
      parameter: 'Lưu huỳnh đioxit (SO₂)',
      concentration: '142.0',
      standard: '500',
    },
    {
      parameter: 'Nitơ oxit (NOx theo NO₂)',
      concentration: '285.6',
      standard: '850',
    },
  ],
  treatmentStatus: 'has_system',
  treatmentTechnology: 'Xyclon + Tháp đệm hấp thụ ướt',
  treatmentEfficiency: 88,
  treatmentCost: 38.5,
  ghgStatus: 'done',
  ghgTotal: '4,120.5',
  solutions: ['energy', 'heat', 'solar'],
  otherSolution: '',
  reductionPotential: 15.5,
};

export function Step6Emissions() {
  const { continueToNextStep, isPending } = useReportActions(
    REPORT_STEP_HREFS.emissions,
  );
  const form = useForm<EmissionsReportValues>({
    defaultValues: DEFAULT_VALUES,
    mode: 'onBlur',
    resolver: zodResolver(emissionsReportSchema),
  });
  const pollutants = useFieldArray({
    control: form.control,
    name: 'pollutants',
  });
  const hasEmission = useWatch({ control: form.control, name: 'hasEmission' });
  const sources =
    useWatch({ control: form.control, name: 'emissionSources' }) ?? [];
  const treatmentStatus = useWatch({
    control: form.control,
    name: 'treatmentStatus',
  });
  const ghgStatus = useWatch({ control: form.control, name: 'ghgStatus' });
  const solutions =
    useWatch({ control: form.control, name: 'solutions' }) ?? [];

  return (
    <ReportFormShell
      completedSteps={[
        'general-production',
        'environment-eco-industrial',
        'wastewater-reuse',
        'solid-waste',
        'byproduct-exchange',
      ]}
      currentStep="emissions"
      description="Hiện trạng phát sinh khí thải và giải pháp giảm phát thải khí nhà kính."
      title="Báo Cáo Hiện Trạng Môi Trường & Xử Lý Chất Thải Doanh Nghiệp"
    >
      <FormProvider {...form}>
        <ReportStepForm onSubmit={form.handleSubmit(continueToNextStep)}>
          <ReportSection title="1. Nguồn phát sinh & quy mô khí thải">
            <ReportRadioGroup
              label="Doanh nghiệp có phát sinh khí thải trong quá trình sản xuất không?"
              name="hasEmission"
              onChange={(value) =>
                form.setValue(
                  'hasEmission',
                  value as EmissionsReportValues['hasEmission'],
                )
              }
              options={[
                { label: 'Có phát sinh khí thải', value: 'yes' },
                { label: 'Không phát sinh', value: 'no' },
              ]}
              required
              value={hasEmission}
            />
            <ReportCheckboxGroup
              label="Nguồn phát sinh khí thải thực tế tại nhà máy"
              onChange={(value) => {
                const next = value as EmissionsReportValues['emissionSources'];
                form.setValue('emissionSources', next);
                if (!next.includes('other')) {
                  form.setValue('otherSource', '');
                }
              }}
              options={[
                { label: 'Lò hơi', value: 'boiler' },
                { label: 'Đốt nhiên liệu', value: 'generator' },
                { label: 'Sơn/phun phủ', value: 'coating' },
                { label: 'Sản xuất hóa chất', value: 'chemical' },
                { label: 'Nguồn khác', value: 'other' },
              ]}
              renderAddon={(value) =>
                value === 'other' ? (
                  <Input
                    aria-label="Nguồn phát sinh khác"
                    className="h-8 flex-1"
                    placeholder="Ghi rõ nguồn khác..."
                    {...form.register('otherSource')}
                  />
                ) : null
              }
              value={sources}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <ReportTextField<EmissionsReportValues>
                label="Ước tính lưu lượng khí thải tổng"
                name="totalFlow"
                unit="Nm³/h"
              />
            </div>
          </ReportSection>
          <ReportSection title="2. Thông số ô nhiễm & hệ thống xử lý">
            <ReportEmissionsTable
              append={pollutants.append}
              fields={pollutants.fields}
              register={form.register}
              remove={pollutants.remove}
            />
            <ReportRadioGroup
              label="Doanh nghiệp đã đầu tư hệ thống xử lý khí thải chuyên dụng chưa?"
              name="treatmentStatus"
              onChange={(value) => {
                const next = value as EmissionsReportValues['treatmentStatus'];
                form.setValue('treatmentStatus', next);
                if (next !== 'has_system') {
                  form.setValue('treatmentTechnology', '');
                  form.setValue('treatmentEfficiency', undefined);
                  form.setValue('treatmentCost', undefined);
                  form.clearErrors(['treatmentEfficiency', 'treatmentCost']);
                }
              }}
              options={[
                { label: 'Có', value: 'has_system' },
                { label: 'Không', value: 'direct' },
              ]}
              required
              value={treatmentStatus}
            />
            {treatmentStatus === 'has_system' ? (
              <div className="grid gap-4 sm:grid-cols-3">
                <ReportTextField<EmissionsReportValues>
                  label="Công nghệ áp dụng"
                  name="treatmentTechnology"
                />
                <ReportNumberField<EmissionsReportValues>
                  label="Hiệu suất ước tính"
                  name="treatmentEfficiency"
                  unit="%"
                />
                <ReportNumberField<EmissionsReportValues>
                  label="Chi phí vận hành"
                  name="treatmentCost"
                  unit="tr.đ/tháng"
                />
              </div>
            ) : null}
            <ReportRadioGroup
              label="Doanh nghiệp đã tính toán phát thải khí nhà kính (tCO₂e) tương đương chưa?"
              name="ghgStatus"
              onChange={(value) => {
                const next = value as EmissionsReportValues['ghgStatus'];
                form.setValue('ghgStatus', next);
                if (next !== 'done') {
                  form.setValue('ghgTotal', '');
                }
              }}
              options={[
                { label: 'Đã tính toán', value: 'done' },
                { label: 'Chưa', value: 'no' },
              ]}
              required
              value={ghgStatus}
            />
            {ghgStatus === 'done' ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <ReportTextField<EmissionsReportValues>
                  label="Tổng ước tính"
                  name="ghgTotal"
                  unit=" tấn/năm"
                />
              </div>
            ) : null}
          </ReportSection>
          <ReportSection title="3. Giải pháp giảm thiểu & tiềm năng giảm phát thải">
            <ReportCheckboxGroup
              label="Giải pháp đã hoặc đang áp dụng"
              onChange={(value) => {
                const selected = value as EmissionsReportValues['solutions'];
                const justSelectedNone =
                  selected.includes('none') && !solutions.includes('none');
                const next: EmissionsReportValues['solutions'] =
                  justSelectedNone
                    ? ['none']
                    : selected.filter((item) => item !== 'none');
                form.setValue('solutions', next);
                if (next.includes('none')) {
                  form.setValue('reductionPotential', undefined);
                  form.clearErrors('reductionPotential');
                }
                if (!next.includes('other')) {
                  form.setValue('otherSolution', '');
                }
              }}
              options={[
                { label: 'Tiết kiệm năng lượng', value: 'energy' },
                { label: 'Tái sử dụng nhiệt', value: 'heat' },
                { label: 'Năng lượng tái tạo', value: 'solar' },
                { label: 'Thu hồi khí', value: 'gas_recovery' },
                { label: 'Khác', value: 'other' },
                { label: 'Chưa thực hiện', value: 'none' },
              ]}
              renderAddon={(value) =>
                value === 'other' ? (
                  <Input
                    aria-label="Giải pháp khác"
                    className="h-8 flex-1"
                    placeholder="Ghi rõ giải pháp khác..."
                    {...form.register('otherSolution')}
                  />
                ) : null
              }
              value={solutions}
            />
            {solutions.includes('none') ? null : (
              <div className="grid gap-4 sm:grid-cols-2">
                <ReportNumberField<EmissionsReportValues>
                  label="Tiềm năng giảm phát thải ước tính"
                  name="reductionPotential"
                  unit="% ước tính"
                />
              </div>
            )}
          </ReportSection>
          <ReportActionBar
            backHref={REPORT_STEP_HREFS['byproduct-exchange'] as Route}
            continueLabel="Hoàn tất & Nộp Báo Cáo"
            isPending={isPending}
          />
        </ReportStepForm>
      </FormProvider>
    </ReportFormShell>
  );
}
