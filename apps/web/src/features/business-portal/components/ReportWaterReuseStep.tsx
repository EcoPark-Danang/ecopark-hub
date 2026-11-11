'use client';

import type { Route } from 'next';

import { zodResolver } from '@hookform/resolvers/zod';
import { FormProvider, useForm } from 'react-hook-form';

import { useReportActions } from '../hooks/useReportActions';
import { REPORT_STEP_HREFS } from '../report-form-helpers';
import {
  type WaterReuseReportValues,
  waterReuseReportSchema,
} from '../schemas/report-step-water-reuse';
import { ReportActionBar } from './ReportFormPrimitives';
import { ReportFormShell } from './ReportFormShell';
import { ReportStepForm, ReportStepHeader } from './ReportStepLayout';
import { ReportWaterReuseOptions } from './ReportWaterReuseOptions';

const DEFAULT_VALUES: WaterReuseReportValues = {
  reuseVolume: 150,
  reusePurposes: ['floor_cleaning', 'landscaping', 'cooling_tower'],
  reusePurposeOther: '',
  qualityStandards: ['pollutant_parameters'],
  pollutantQuality:
    'TSS ≤ 10 mg/L, BOD₅ ≤ 15 mg/L, COD ≤ 30 mg/L, pH 6.5 - 8.5',
  industryQuality: '',
  specialQuality: '',
  maxReuseCost: 7500,
  pilotReadiness: 'support_needed',
  obstacles: ['investment_cost', 'quality_stability'],
  obstaclesOther: '',
};

export function ReportWaterReuseStep() {
  const { continueToNextStep, isPending, isSaving, saveDraft, saved } =
    useReportActions(REPORT_STEP_HREFS.waste);
  const form = useForm<WaterReuseReportValues>({
    defaultValues: DEFAULT_VALUES,
    mode: 'onBlur',
    resolver: zodResolver(waterReuseReportSchema),
  });

  return (
    <ReportFormShell
      completedSteps={['general', 'materials', 'energy', 'water', 'wastewater']}
      currentStep="emissions"
      description="Khảo sát nhu cầu, tiêu chuẩn và mức độ sẵn sàng tái sử dụng nước thải sau xử lý."
      footer={
        <p className="text-xs leading-relaxed text-slate-500">
          Dữ liệu giúp Ban Quản lý KCN xác định cơ hội tuần hoàn nước và kết nối
          các doanh nghiệp có nhu cầu phù hợp.
        </p>
      }
      title="Phiếu Khảo Sát Chuyển Đổi KCN Sinh Thái 2026"
    >
      <ReportStepHeader
        eyebrow="Bước 6 / 9 · Mục 3.2"
        title="Tiềm năng &amp; nhu cầu tái sử dụng nước thải sau xử lý"
      />
      <FormProvider {...form}>
        <ReportStepForm onSubmit={form.handleSubmit(continueToNextStep)}>
          <ReportWaterReuseOptions />
          {saved ? (
            <p className="text-sm text-emerald-700" role="status">
              Đã lưu bước 6 trên giao diện
            </p>
          ) : null}
          <ReportActionBar
            backHref={REPORT_STEP_HREFS.wastewater as Route}
            continueLabel="Lưu & Tiếp tục"
            isPending={isPending}
            isSaving={isSaving}
            onSave={saveDraft}
          />
        </ReportStepForm>
      </FormProvider>
    </ReportFormShell>
  );
}
