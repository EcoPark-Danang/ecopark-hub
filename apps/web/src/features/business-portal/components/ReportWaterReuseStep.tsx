'use client';

import type { Route } from 'next';

import { zodResolver } from '@hookform/resolvers/zod';
import { FormProvider, useForm, useWatch } from 'react-hook-form';

import { useReportActions } from '../hooks/useReportActions';
import { REPORT_STEP_HREFS } from '../report-form-helpers';
import {
  type WaterReuseReportValues,
  waterReuseReportSchema,
} from '../schemas/report-step-water-reuse';
import {
  ReportActionBar,
  ReportFieldError,
  ReportInfoAlert,
  ReportSection,
  ReportUnitInput,
} from './ReportFormPrimitives';
import { ReportFormShell } from './ReportFormShell';
import { ReportNumberField } from './ReportNumberField';
import { ReportStepForm, ReportStepHeader } from './ReportStepLayout';
import { ReportTextField } from './ReportTextField';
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
  symbiosisEnabled: true,
};

export function ReportWaterReuseStep() {
  const { continueToNextStep, isPending, isSaving, saveDraft, saved } =
    useReportActions(REPORT_STEP_HREFS.waste);
  const form = useForm<WaterReuseReportValues>({
    defaultValues: DEFAULT_VALUES,
    mode: 'onBlur',
    resolver: zodResolver(waterReuseReportSchema),
  });
  const purposes = useWatch({ control: form.control, name: 'reusePurposes' });
  const qualityStandards = useWatch({
    control: form.control,
    name: 'qualityStandards',
  });
  const pilotReadiness = useWatch({
    control: form.control,
    name: 'pilotReadiness',
  });
  const obstacles = useWatch({ control: form.control, name: 'obstacles' });
  const symbiosisEnabled = useWatch({
    control: form.control,
    name: 'symbiosisEnabled',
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
      <ReportInfoAlert>
        Vui lòng ước tính theo công suất trung bình gần nhất và lựa chọn các
        tiêu chuẩn chất lượng phù hợp với mục đích sử dụng dự kiến.
      </ReportInfoAlert>
      <FormProvider {...form}>
        <ReportStepForm onSubmit={form.handleSubmit(continueToNextStep)}>
          <ReportSection title="Nhu cầu tái sử dụng">
            <ReportNumberField<WaterReuseReportValues>
              label="Lưu lượng mong muốn tái sử dụng (ước tính)"
              name="reuseVolume"
              required
              unit="m³/ngày"
            />
            <ReportWaterReuseOptions
              obstacles={obstacles}
              onObstaclesChange={(value) =>
                form.setValue(
                  'obstacles',
                  value as WaterReuseReportValues['obstacles'],
                )
              }
              onPurposesChange={(value) =>
                form.setValue(
                  'reusePurposes',
                  value as WaterReuseReportValues['reusePurposes'],
                )
              }
              onQualityChange={(value) =>
                form.setValue(
                  'qualityStandards',
                  value as WaterReuseReportValues['qualityStandards'],
                )
              }
              onReadinessChange={(value) =>
                form.setValue(
                  'pilotReadiness',
                  value as WaterReuseReportValues['pilotReadiness'],
                )
              }
              pilotReadiness={pilotReadiness}
              purposes={purposes}
              qualityStandards={qualityStandards}
            />
            <ReportTextField<WaterReuseReportValues>
              label="Mục đích khác (nếu có)"
              name="reusePurposeOther"
              placeholder="Ghi rõ mục đích sử dụng khác..."
            />
            <ReportTextField<WaterReuseReportValues>
              label="Thông số chất lượng ô nhiễm mong muốn"
              name="pollutantQuality"
              placeholder="Ví dụ: TSS ≤ 30 mg/L, BOD ≤ 15 mg/L..."
            />
            <ReportTextField<WaterReuseReportValues>
              label="Quy chuẩn hoặc tiêu chuẩn nội bộ"
              name="industryQuality"
              placeholder="Ví dụ: QCVN 40:2011/BTNMT (Cột A)..."
            />
            <ReportTextField<WaterReuseReportValues>
              label="Yêu cầu chất lượng đặc thù khác"
              name="specialQuality"
              placeholder="Ghi rõ chỉ tiêu đặc thù nếu có..."
            />
            <div className="space-y-2">
              <label
                className="text-sm font-medium text-slate-800"
                htmlFor="maxReuseCost"
              >
                Chi phí tối đa DN chấp nhận chi trả cho nước tái sử dụng{' '}
                <span className="text-rose-500">*</span>
              </label>
              <ReportUnitInput
                id="maxReuseCost"
                min="0"
                type="number"
                unit="VNĐ/m³"
                {...form.register('maxReuseCost', { valueAsNumber: true })}
              />
              <p className="text-xs text-emerald-700">
                So sánh giá cấp nước sạch KCN Đà Nẵng: 13,200 VNĐ/m³ · tiết kiệm
                khoảng 43%
              </p>
              <ReportFieldError
                message={form.formState.errors.maxReuseCost?.message}
              />
            </div>
          </ReportSection>
          <ReportSection title="Cơ hội kết nối mạng lưới cộng sinh nước">
            <div className="rounded-lg bg-emerald-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    2 đối tác phù hợp
                  </p>
                  <p className="text-xs leading-relaxed text-slate-600">
                    Nhà máy Cơ khí Lô B4 &amp; Trạm BT Thương Phẩm · khoảng cách
                    350m · nhu cầu khoảng 200 m³/ngày.
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium">
                  Đồng ý kết nối
                  <input
                    aria-label="Đồng ý kết nối"
                    checked={symbiosisEnabled}
                    className="size-4 accent-emerald-600"
                    onChange={(event) =>
                      form.setValue('symbiosisEnabled', event.target.checked)
                    }
                    type="checkbox"
                  />
                </label>
              </div>
            </div>
          </ReportSection>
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
