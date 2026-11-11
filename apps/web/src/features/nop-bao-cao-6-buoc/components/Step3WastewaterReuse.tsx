'use client';

import { useState } from 'react';

import type { Route } from 'next';

import { zodResolver } from '@hookform/resolvers/zod';
import type { UseFieldArrayAppend } from 'react-hook-form';
import {
  FormProvider,
  useFieldArray,
  useForm,
  useWatch,
} from 'react-hook-form';

import {
  ReportActionBar,
  ReportFieldError,
  ReportFieldLabel,
  ReportFilePicker,
  ReportInfoAlert,
  ReportRadioGroup,
  ReportSection,
  ReportUnitInput,
} from '@/features/business-portal/components/ReportFormPrimitives';
import { ReportNumberField } from '@/features/business-portal/components/ReportNumberField';
import { ReportStepForm } from '@/features/business-portal/components/ReportStepLayout';
import { ReportTextField } from '@/features/business-portal/components/ReportTextField';
import { ReportWastewaterTables } from '@/features/business-portal/components/ReportWastewaterTables';
import { ReportWaterReuseOptions } from '@/features/business-portal/components/ReportWaterReuseOptions';
import { isAllowedReportFile } from '@/features/business-portal/report-form-helpers';
import type { WastewaterReportValues } from '@/features/business-portal/schemas/report-step-wastewater';

import { useReportActions } from '../hooks/useReportActions';
import { REPORT_STEP_HREFS } from '../report-form-helpers';
import {
  type Step3WastewaterReuseValues,
  step3WastewaterReuseSchema,
} from '../schemas/step3-wastewater-reuse';
import { ReportFormShell } from './ReportFormShell';

const DEFAULT_VALUES: Step3WastewaterReuseValues = {
  // Quản lý nước thải (báo cáo cũ - bước 5)
  wastewaterFlow: 280,
  dischargePermit: '89/GPMT-BQLKCNC ngày 15/01/2024',
  processRows: [
    {
      stage: 'Làm mát máy móc / Trao đổi nhiệt',
      percentage: 45,
      characteristic: 'Nhiệt độ cao (~42°C), ít chất hữu cơ',
    },
    {
      stage: 'Tẩy rửa máy móc & Súc bồn',
      percentage: 25,
      characteristic: 'Chất tẩy rửa, dầu mỡ khoáng, pH kiềm',
    },
  ],
  treatmentCapacity: 400,
  treatmentSystems: [
    {
      name: 'Hệ 1 (Sinh hoạt & sơ chế)',
      capacity: 150,
      technology: 'Bể tách mỡ + Keo tụ sơ bộ',
    },
    {
      name: 'Hệ 2 (Hóa lý / Mạ & bề mặt)',
      capacity: 100,
      technology: 'Fenton, trung hòa pH',
    },
  ],
  pollutants: [
    {
      parameter: 'Độ pH',
      unit: '-',
      influent: '9.2',
      effluent: '7.3',
      standard: 'Cột A (6 - 9)',
    },
    {
      parameter: 'Tổng chất rắn lơ lửng (TSS)',
      unit: 'mg/L',
      influent: '285.0',
      effluent: '32.5',
      standard: 'Cột B < 100 mg/L',
    },
  ],
  operatingCost: 12800,
  dischargeMode: 'direct_treatment_plant',

  // Tái sử dụng nước thải (báo cáo cũ - bước 6)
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

export function Step3WastewaterReuse() {
  const [file, setFile] = useState<File | undefined>(() =>
    typeof File === 'undefined'
      ? undefined
      : new File(['sample'], 'KQ_QuanTrac_Q4_2024.pdf', {
          type: 'application/pdf',
        }),
  );
  const [fileError, setFileError] = useState<string>();
  const { continueToNextStep, isPending, isSaving, saveDraft, saved } =
    useReportActions(REPORT_STEP_HREFS['solid-waste']);
  const form = useForm<Step3WastewaterReuseValues>({
    defaultValues: DEFAULT_VALUES,
    mode: 'onBlur',
    resolver: zodResolver(step3WastewaterReuseSchema),
  });
  const processRows = useFieldArray({
    control: form.control,
    name: 'processRows',
  });
  const treatmentSystems = useFieldArray({
    control: form.control,
    name: 'treatmentSystems',
  });
  const pollutants = useFieldArray({
    control: form.control,
    name: 'pollutants',
  });
  const dischargeMode = useWatch({
    control: form.control,
    name: 'dischargeMode',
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

  const selectFile = (nextFile: File | undefined) => {
    setFileError(undefined);
    if (!nextFile) return;
    if (!isAllowedReportFile(nextFile)) {
      setFile(undefined);
      setFileError('Định dạng tệp không được hỗ trợ hoặc vượt quá 25MB');
      return;
    }
    setFile(nextFile);
  };

  return (
    <ReportFormShell
      completedSteps={['general-production', 'environment-eco-industrial']}
      currentStep="wastewater-reuse"
      description="Hiện trạng quản lý, xử lý nước thải và nhu cầu tái sử dụng nước thải sau xử lý của doanh nghiệp."
      alert={
        <ReportInfoAlert>
          Vui lòng ước tính theo công suất trung bình gần nhất và lựa chọn các
          tiêu chuẩn chất lượng phù hợp với mục đích sử dụng dự kiến.
        </ReportInfoAlert>
      }
      title="Phiếu Khảo Sát Chuyển Đổi KCN Sinh Thái 2026"
    >
      <FormProvider {...form}>
        <ReportStepForm onSubmit={form.handleSubmit(continueToNextStep)}>
          <ReportSection title="1. Thông tin dòng thải & hệ thống xử lý">
            <div className="grid gap-4 sm:grid-cols-2">
              <ReportNumberField<Step3WastewaterReuseValues>
                label="Lưu lượng nước thải trung bình"
                name="wastewaterFlow"
                required
                unit="m³/ngày"
              />
              <ReportTextField<Step3WastewaterReuseValues>
                label="Giấy phép xả thải / GPMT số"
                name="dischargePermit"
                required
              />
            </div>
            <ReportNumberField<Step3WastewaterReuseValues>
              label="Tổng công suất hệ thống xử lý nước thải"
              name="treatmentCapacity"
              unit="m³/ngày đêm"
            />
            <ReportWastewaterTables
              appendPollutant={
                pollutants.append as unknown as UseFieldArrayAppend<
                  WastewaterReportValues,
                  'pollutants'
                >
              }
              appendProcess={
                processRows.append as unknown as UseFieldArrayAppend<
                  WastewaterReportValues,
                  'processRows'
                >
              }
              appendTreatment={
                treatmentSystems.append as unknown as UseFieldArrayAppend<
                  WastewaterReportValues,
                  'treatmentSystems'
                >
              }
              pollutantFields={pollutants.fields}
              processFields={processRows.fields}
              register={form.register}
              removePollutant={pollutants.remove}
              removeProcess={processRows.remove}
              removeTreatment={treatmentSystems.remove}
              treatmentFields={treatmentSystems.fields}
            />
          </ReportSection>

          <ReportSection title="2. Chi phí & Hiện trạng đấu nối">
            <ReportNumberField<Step3WastewaterReuseValues>
              label="Chi phí vận hành trung bình"
              name="operatingCost"
              unit="VNĐ/m³"
            />
            <ReportRadioGroup
              label="Phương thức đấu nối xả thải hiện tại"
              name="dischargeMode"
              onChange={(value) =>
                form.setValue(
                  'dischargeMode',
                  value as Step3WastewaterReuseValues['dischargeMode'],
                )
              }
              options={[
                {
                  label: 'Đấu nối trực tiếp về TXL',
                  value: 'direct_treatment_plant',
                },
                { label: 'Không đấu nối', value: 'no_connection' },
                { label: 'Xả ra nguồn tiếp nhận', value: 'receiving_water' },
              ]}
              required
              value={dischargeMode}
            />
          </ReportSection>

          <ReportSection title="3. Hồ sơ quan trắc & kết quả phân tích đính kèm">
            <ReportFieldLabel>Hồ sơ quan trắc gần nhất</ReportFieldLabel>
            <ReportFilePicker
              file={file}
              onFileChange={selectFile}
              onRemove={() => setFile(undefined)}
            />
            <ReportFieldError message={fileError} />
          </ReportSection>

          <ReportSection title="4. Nhu cầu tái sử dụng">
            <ReportNumberField<Step3WastewaterReuseValues>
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
                  value as Step3WastewaterReuseValues['obstacles'],
                )
              }
              onPurposesChange={(value) =>
                form.setValue(
                  'reusePurposes',
                  value as Step3WastewaterReuseValues['reusePurposes'],
                )
              }
              onQualityChange={(value) =>
                form.setValue(
                  'qualityStandards',
                  value as Step3WastewaterReuseValues['qualityStandards'],
                )
              }
              onReadinessChange={(value) =>
                form.setValue(
                  'pilotReadiness',
                  value as Step3WastewaterReuseValues['pilotReadiness'],
                )
              }
              pilotReadiness={pilotReadiness}
              purposes={purposes}
              qualityStandards={qualityStandards}
            />
            <ReportTextField<Step3WastewaterReuseValues>
              label="Mục đích khác (nếu có)"
              name="reusePurposeOther"
              placeholder="Ghi rõ mục đích sử dụng khác..."
            />
            <ReportTextField<Step3WastewaterReuseValues>
              label="Thông số chất lượng ô nhiễm mong muốn"
              name="pollutantQuality"
              placeholder="Ví dụ: TSS ≤ 30 mg/L, BOD ≤ 15 mg/L..."
            />
            <ReportTextField<Step3WastewaterReuseValues>
              label="Quy chuẩn hoặc tiêu chuẩn nội bộ"
              name="industryQuality"
              placeholder="Ví dụ: QCVN 40:2011/BTNMT (Cột A)..."
            />
            <ReportTextField<Step3WastewaterReuseValues>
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

          <ReportSection title="5. Cơ hội kết nối mạng lưới cộng sinh nước">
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
              Đã lưu bản nháp trên giao diện
            </p>
          ) : null}
          <ReportActionBar
            backHref={REPORT_STEP_HREFS['environment-eco-industrial'] as Route}
            continueLabel="Tiếp tục"
            isPending={isPending}
            isSaving={isSaving}
            onSave={saveDraft}
          />
        </ReportStepForm>
      </FormProvider>
    </ReportFormShell>
  );
}
