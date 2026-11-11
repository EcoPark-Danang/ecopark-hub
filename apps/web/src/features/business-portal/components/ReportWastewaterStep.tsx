'use client';

import { useState } from 'react';

import type { Route } from 'next';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  FormProvider,
  useFieldArray,
  useForm,
  useWatch,
} from 'react-hook-form';

import { useReportActions } from '../hooks/useReportActions';
import { REPORT_STEP_HREFS, isAllowedReportFile } from '../report-form-helpers';
import {
  type WastewaterReportValues,
  wastewaterReportSchema,
} from '../schemas/report-step-wastewater';
import {
  ReportActionBar,
  ReportFieldError,
  ReportFieldLabel,
  ReportFilePicker,
  ReportRadioGroup,
  ReportSection,
} from './ReportFormPrimitives';
import { ReportFormShell } from './ReportFormShell';
import { ReportNumberField } from './ReportNumberField';
import { ReportStepForm, ReportStepHeader } from './ReportStepLayout';
import { ReportTextField } from './ReportTextField';
import { ReportWastewaterTables } from './ReportWastewaterTables';

const DEFAULT_VALUES: WastewaterReportValues = {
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
};

export function ReportWastewaterStep() {
  const [file, setFile] = useState<File | undefined>(() =>
    typeof File === 'undefined'
      ? undefined
      : new File(['sample'], 'KQ_QuanTrac_Q4_2024.pdf', {
          type: 'application/pdf',
        }),
  );
  const [fileError, setFileError] = useState<string>();
  const { continueToNextStep, isPending, isSaving, saveDraft, saved } =
    useReportActions(REPORT_STEP_HREFS.emissions);
  const form = useForm<WastewaterReportValues>({
    defaultValues: DEFAULT_VALUES,
    mode: 'onBlur',
    resolver: zodResolver(wastewaterReportSchema),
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
      completedSteps={['general', 'materials', 'energy', 'water']}
      currentStep="wastewater"
      description="Thu thập hiện trạng lưu lượng, công nghệ xử lý và kết quả quan trắc nước thải của doanh nghiệp."
      footer={
        <p className="text-xs leading-relaxed text-slate-500">
          Vui lòng đối chiếu số liệu với giấy phép môi trường và kết quả quan
          trắc gần nhất trước khi lưu biểu mẫu.
        </p>
      }
      title="Phiếu Khảo Sát Chuyển Đổi KCN Sinh Thái 2026"
    >
      <ReportStepHeader
        eyebrow="Bước 5 / 9 · Mục 3.1"
        title="Hiện trạng quản lý &amp; xử lý nước thải"
      />
      <FormProvider {...form}>
        <ReportStepForm onSubmit={form.handleSubmit(continueToNextStep)}>
          <ReportSection title="Thông tin dòng thải & hệ thống xử lý">
            <div className="grid gap-4 sm:grid-cols-2">
              <ReportNumberField<WastewaterReportValues>
                label="Lưu lượng nước thải trung bình"
                name="wastewaterFlow"
                required
                unit="m³/ngày"
              />
              <ReportTextField<WastewaterReportValues>
                label="Giấy phép xả thải / GPMT số"
                name="dischargePermit"
                required
              />
            </div>
            <ReportNumberField<WastewaterReportValues>
              label="Tổng công suất hệ thống xử lý nước thải"
              name="treatmentCapacity"
              unit="m³/ngày đêm"
            />
            <ReportWastewaterTables
              appendPollutant={pollutants.append}
              appendProcess={processRows.append}
              appendTreatment={treatmentSystems.append}
              pollutantFields={pollutants.fields}
              processFields={processRows.fields}
              register={form.register}
              removePollutant={pollutants.remove}
              removeProcess={processRows.remove}
              removeTreatment={treatmentSystems.remove}
              treatmentFields={treatmentSystems.fields}
            />
          </ReportSection>

          <ReportSection title="Chi phí & Hiện trạng đấu nối">
            <ReportNumberField<WastewaterReportValues>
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
                  value as WastewaterReportValues['dischargeMode'],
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

          <ReportSection title="Hồ sơ quan trắc & kết quả phân tích đính kèm">
            <ReportFieldLabel>Hồ sơ quan trắc gần nhất</ReportFieldLabel>
            <ReportFilePicker
              file={file}
              onFileChange={selectFile}
              onRemove={() => setFile(undefined)}
            />
            <ReportFieldError message={fileError} />
          </ReportSection>

          {saved ? (
            <p className="text-sm text-emerald-700" role="status">
              Đã lưu bước 5 trên giao diện
            </p>
          ) : null}
          <ReportActionBar
            backHref={REPORT_STEP_HREFS.water as Route}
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
