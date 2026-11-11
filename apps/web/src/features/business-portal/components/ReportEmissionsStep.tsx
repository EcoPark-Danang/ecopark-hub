'use client';

import type { Route } from 'next';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  FormProvider,
  useFieldArray,
  useForm,
  useWatch,
} from 'react-hook-form';

import { useReportActions } from '../hooks/useReportActions';
import { REPORT_STEP_HREFS } from '../report-form-helpers';
import {
  type EmissionsReportValues,
  emissionsReportSchema,
} from '../schemas/report-step-emissions';
import { ReportEmissionsTable } from './ReportEmissionsTable';
import {
  ReportActionBar,
  ReportCheckboxGroup,
  ReportRadioGroup,
  ReportSection,
} from './ReportFormPrimitives';
import { ReportFormShell } from './ReportFormShell';
import { ReportNumberField } from './ReportNumberField';
import { ReportStepForm, ReportStepHeader } from './ReportStepLayout';
import { ReportTextField } from './ReportTextField';

const DEFAULT_VALUES: EmissionsReportValues = {
  hasEmission: 'yes',
  emissionSources: ['boiler', 'generator'],
  otherSource: '',
  totalFlow: '32,500',
  stackCount: 2,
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
  scope1: '2,480.0',
  scope2: '1,640.5',
  solutions: ['energy', 'heat', 'solar'],
  otherSolution: '',
  reductionPotential: 15.5,
  expectedReduction: '638.7',
};

export function ReportEmissionsStep() {
  const { continueToNextStep, isPending, isSaving, saveDraft, saved } =
    useReportActions(REPORT_STEP_HREFS.review);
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
        'general',
        'materials',
        'energy',
        'water',
        'wastewater',
        'emissions',
        'waste',
        'compliance',
      ]}
      currentStep="review"
      description="Thu thập nguồn phát sinh, nồng độ ô nhiễm và giải pháp giảm phát thải khí nhà kính."
      footer={
        <p className="text-xs leading-relaxed text-slate-500">
          Hoàn tất biểu mẫu để chuyển sang bước xác nhận và nộp báo cáo.
        </p>
      }
      title="Phiếu Khảo Sát Chuyển Đổi KCN Sinh Thái 2026"
    >
      <ReportStepHeader
        eyebrow="Bước 9 / 9 · Khí thải &amp; Ký nộp"
        title="Quản Lý Khí Thải &amp; Tiềm Năng Giảm Phát Thải"
      />
      <FormProvider {...form}>
        <ReportStepForm onSubmit={form.handleSubmit(continueToNextStep)}>
          <ReportSection title="Nguồn phát sinh & quy mô khí thải">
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
              onChange={(value) =>
                form.setValue(
                  'emissionSources',
                  value as EmissionsReportValues['emissionSources'],
                )
              }
              options={[
                { label: 'Lò hơi công nghiệp', value: 'boiler' },
                { label: 'Máy phát điện dự phòng', value: 'generator' },
                { label: 'Dây chuyền sơn / phun phủ', value: 'coating' },
                { label: 'Pha chế hóa chất / dung môi', value: 'chemical' },
                { label: 'Nguồn khác', value: 'other' },
              ]}
              value={sources}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <ReportTextField<EmissionsReportValues>
                label="Nguồn phát sinh khác"
                name="otherSource"
              />
              <ReportTextField<EmissionsReportValues>
                label="Ước tính lưu lượng khí thải tổng"
                name="totalFlow"
              />
              <ReportNumberField<EmissionsReportValues>
                label="Số lượng ống khói / điểm xả"
                name="stackCount"
                unit="Ống"
              />
            </div>
          </ReportSection>
          <ReportSection title="Thông số ô nhiễm & hệ thống xử lý">
            <ReportEmissionsTable
              append={pollutants.append}
              fields={pollutants.fields}
              register={form.register}
              remove={pollutants.remove}
            />
            <ReportRadioGroup
              label="Doanh nghiệp đã đầu tư hệ thống xử lý khí thải chuyên dụng chưa?"
              name="treatmentStatus"
              onChange={(value) =>
                form.setValue(
                  'treatmentStatus',
                  value as EmissionsReportValues['treatmentStatus'],
                )
              }
              options={[
                { label: 'Có hệ thống xử lý', value: 'has_system' },
                { label: 'Chưa có / xả trực tiếp', value: 'direct' },
                { label: 'Không áp dụng', value: 'not_applicable' },
              ]}
              required
              value={treatmentStatus}
            />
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
            <ReportRadioGroup
              label="Doanh nghiệp đã tính toán phát thải khí nhà kính (tCO₂e) chưa?"
              name="ghgStatus"
              onChange={(value) =>
                form.setValue(
                  'ghgStatus',
                  value as EmissionsReportValues['ghgStatus'],
                )
              }
              options={[
                { label: 'Đã kiểm kê', value: 'done' },
                { label: 'Đang triển khai', value: 'in_progress' },
                { label: 'Chưa thực hiện', value: 'no' },
              ]}
              required
              value={ghgStatus}
            />
            <div className="grid gap-4 sm:grid-cols-3">
              <ReportTextField<EmissionsReportValues>
                label="Tổng GHG ước tính"
                name="ghgTotal"
              />
              <ReportTextField<EmissionsReportValues>
                label="Scope 1 (Trực tiếp)"
                name="scope1"
              />
              <ReportTextField<EmissionsReportValues>
                label="Scope 2 (Điện lưới)"
                name="scope2"
              />
            </div>
          </ReportSection>
          <ReportSection title="Giải pháp giảm thiểu & tiềm năng giảm phát thải">
            <ReportCheckboxGroup
              label="Giải pháp đã hoặc đang áp dụng"
              onChange={(value) =>
                form.setValue(
                  'solutions',
                  value as EmissionsReportValues['solutions'],
                )
              }
              options={[
                {
                  label: 'Tiết kiệm năng lượng & biến tần VFD',
                  value: 'energy',
                },
                { label: 'Thu hồi nhiệt thải lò hơi', value: 'heat' },
                { label: 'Điện mặt trời áp mái', value: 'solar' },
                { label: 'Chuyển đổi nhiên liệu Biomass', value: 'biomass' },
                { label: 'Tối ưu hiệu suất đốt', value: 'combustion' },
                { label: 'Giải pháp khác', value: 'other' },
              ]}
              value={solutions}
            />
            <ReportTextField<EmissionsReportValues>
              label="Giải pháp khác"
              name="otherSolution"
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <ReportNumberField<EmissionsReportValues>
                label="Tiềm năng giảm phát thải ước tính"
                name="reductionPotential"
                unit="% ước tính"
              />
              <ReportTextField<EmissionsReportValues>
                label="Lượng phát thải kỳ vọng giảm"
                name="expectedReduction"
              />
            </div>
          </ReportSection>
          {saved ? (
            <p className="text-sm text-emerald-700" role="status">
              Đã lưu bước 9 trên giao diện
            </p>
          ) : null}
          <ReportActionBar
            backHref={REPORT_STEP_HREFS.compliance as Route}
            continueLabel="Hoàn tất & Nộp Báo Cáo"
            isPending={isPending}
            isSaving={isSaving}
            onSave={saveDraft}
          />
        </ReportStepForm>
      </FormProvider>
    </ReportFormShell>
  );
}
