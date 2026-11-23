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
import { isAllowedReportFile } from '../report-form-helpers';
import { REPORT_STEP_HREFS } from '../report-form-helpers';
import {
  PROCESS_SHARE_TOTAL,
  type Step3WastewaterReuseValues,
  step3WastewaterReuseSchema,
  toStep3Payload,
} from '../schemas/step3-wastewater-reuse';
import {
  ReportActionBar,
  ReportFieldError,
  ReportFieldLabel,
  ReportFilePicker,
  ReportInfoAlert,
  ReportRadioGroup,
  ReportSubsection,
} from './ReportFormPrimitives';
import { ReportFormShell } from './ReportFormShell';
import { ReportNumberField } from './ReportNumberField';
import { ReportStepForm } from './ReportStepLayout';
import { ReportTextField } from './ReportTextField';
import { ReportWastewaterTables } from './ReportWastewaterTables';
import { ReportWaterReuseOptions } from './ReportWaterReuseOptions';

const DEFAULT_VALUES: Step3WastewaterReuseValues = {
  // Quản lý nước thải (báo cáo cũ - bước 5)
  wastewaterFlow: 280,
  processRows: [
    {
      stage: 'Làm mát máy móc / Trao đổi nhiệt',
      percentage: 45,
    },
    {
      stage: 'Tẩy rửa máy móc & Súc bồn',
      percentage: 25,
    },
    {
      stage: 'Vệ sinh nhà xưởng & Sinh hoạt',
      percentage: 30,
    },
  ],
  treatmentCapacity: 400,
  treatmentSystems: [
    {
      name: 'Hệ 1 (Sinh hoạt & sơ chế)',
      capacity: 150,
    },
    {
      name: 'Hệ 2 (Hóa lý / Mạ & bề mặt)',
      capacity: 100,
    },
  ],
  pollutants: [
    {
      parameter: 'pH',
      unit: '-',
      influent: null,
      effluent: null,
      standard: '',
    },
    {
      parameter: 'TSS',
      unit: 'mg/L',
      influent: null,
      effluent: null,
      standard: '',
    },
    {
      parameter: 'BOD',
      unit: 'mg/L',
      influent: null,
      effluent: null,
      standard: '',
    },
    {
      parameter: 'COD',
      unit: 'mg/L',
      influent: null,
      effluent: null,
      standard: '',
    },
    {
      parameter: 'N-NH4',
      unit: 'mg/L',
      influent: null,
      effluent: null,
      standard: '',
    },
    {
      parameter: 'T-N',
      unit: 'mg/L',
      influent: null,
      effluent: null,
      standard: '',
    },
    {
      parameter: 'T-P',
      unit: 'mg/L',
      influent: null,
      effluent: null,
      standard: '',
    },
  ],
  operatingCost: '',
  dischargeMode: 'direct_treatment_plant',

  // Tái sử dụng nước thải (báo cáo cũ - bước 6)
  reuseDemand: 'yes',
  reuseVolume: 150,
  reusePurposes: ['floor_cleaning', 'landscaping', 'cooling_tower'],
  reusePurposeOther: '',
  qualityStandard: 'pollutant_parameters',
  pollutantQuality:
    'TSS ≤ 10 mg/L, BOD₅ ≤ 15 mg/L, COD ≤ 30 mg/L, pH 6.5 - 8.5',
  industryQuality: '',
  specialQuality: '',
  maxReuseCost: 7500,
  pilotReadiness: 'support_needed',
  obstacles: ['investment_cost', 'quality_stability'],
  obstaclesOther: '',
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
  const { continueToNextStep, isPending } = useReportActions(
    REPORT_STEP_HREFS['solid-waste'],
  );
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
  const [
    dischargeMode,
    processRowValues,
    wastewaterFlow,
    treatmentCapacity,
    reuseDemand,
  ] = useWatch({
    control: form.control,
    name: [
      'dischargeMode',
      'processRows',
      'wastewaterFlow',
      'treatmentCapacity',
      'reuseDemand',
    ],
  });
  const processShare = processRowValues.reduce(
    (total, row) =>
      total + (Number.isFinite(row.percentage) ? row.percentage : 0),
    0,
  );
  const processShareMatches =
    Math.abs(processShare - PROCESS_SHARE_TOTAL) < 0.01;
  const processRowsErrors = form.formState.errors.processRows;
  const processShareError =
    processRowsErrors?.root?.message ?? processRowsErrors?.message;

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
      description="Hiện trạng xử lý nước thải và nhu cầu tái sử dụng nước thải sau xử lý."
      alert={
        <ReportInfoAlert>
          Vui lòng ước tính theo công suất trung bình gần nhất và lựa chọn các
          tiêu chuẩn chất lượng phù hợp với mục đích sử dụng dự kiến.
        </ReportInfoAlert>
      }
      title="Báo Cáo Hiện Trạng Môi Trường & Xử Lý Chất Thải Doanh Nghiệp"
    >
      <FormProvider {...form}>
        <ReportStepForm
          onSubmit={form.handleSubmit((values) =>
            continueToNextStep(toStep3Payload(values)),
          )}
        >
          <ReportWastewaterTables
            appendPollutant={pollutants.append}
            appendProcess={processRows.append}
            appendTreatment={treatmentSystems.append}
            pollutantFields={pollutants.fields}
            processFields={processRows.fields}
            processIntro={
              <div className="space-y-4">
                <ReportNumberField<Step3WastewaterReuseValues>
                  inputClassName="sm:max-w-[calc(50%-0.5rem)]"
                  label="Lưu lượng nước thải trung bình"
                  name="wastewaterFlow"
                  required
                  unit="m³/ngày"
                />
                <ReportFieldLabel help="Ước tính % tổng lưu lượng, ghi rõ tên công đoạn và phần trăm nước sử dụng cho công đoạn (nếu có)">
                  Phân bổ lưu lượng nước thải theo công đoạn sản xuất
                </ReportFieldLabel>
              </div>
            }
            processError={processShareError}
            processSummary={
              <span
                className={processShareMatches ? undefined : 'text-rose-600'}
              >
                {`Tổng: ${Number(processShare.toFixed(2))}% (${wastewaterFlow ?? 0} m³/ngày)`}
              </span>
            }
            register={form.register}
            removePollutant={pollutants.remove}
            removeProcess={processRows.remove}
            removeTreatment={treatmentSystems.remove}
            treatmentFields={treatmentSystems.fields}
            treatmentIntro={
              <div className="space-y-4">
                <ReportNumberField<Step3WastewaterReuseValues>
                  inputClassName="sm:max-w-[calc(50%-0.5rem)]"
                  label="Tổng công suất hệ thống xử lý nước thải tại chỗ"
                  name="treatmentCapacity"
                  unit="m³/ngày đêm"
                />
                <ReportFieldLabel help="Mô tả tổng hệ thống xử lý nước thải gồm những hệ nào và công suất xử lý của từng hệ">
                  Công suất theo từng module xử lý nước thải
                </ReportFieldLabel>
              </div>
            }
            treatmentSummary={`Tổng công suất: ${treatmentCapacity ?? 0} m³/ngày đêm`}
          />

          <ReportSubsection
            aside={<span className="text-rose-500">*</span>}
            title="4. Chi phí vận hành & Hiện trạng đấu nối nước thải"
          >
            <ReportTextField<Step3WastewaterReuseValues>
              label="Chi phí vận hành trung bình"
              name="operatingCost"
              placeholder="Ví dụ: 10,000 VND/m3 hay 2,000,000 VND/tháng"
            />
            <ReportRadioGroup
              label="Phương thức đấu nối xả thải hiện tại:"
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
                {
                  label: 'Xả thải nước sau xử lí ra nguồn tiếp nhận',
                  value: 'receiving_water',
                },
              ]}
              orientation="vertical"
              value={dischargeMode}
            />
          </ReportSubsection>

          <ReportSubsection title="5. Hồ sơ quan trắc & kết quả phân tích đính kèm">
            <ReportFilePicker
              file={file}
              onFileChange={selectFile}
              onRemove={() => setFile(undefined)}
            />
            <ReportFieldError message={fileError} />
          </ReportSubsection>

          <ReportSubsection title="6. Tiềm năng & nhu cầu tái sử dụng nước thải sau xử lý">
            <ReportRadioGroup
              label="Doanh nghiệp có nhu cầu sử dụng nước thải sau xử lý không?"
              name="reuseDemand"
              onChange={(value) =>
                form.setValue(
                  'reuseDemand',
                  value as Step3WastewaterReuseValues['reuseDemand'],
                  { shouldValidate: form.formState.isSubmitted },
                )
              }
              options={[
                { label: 'Có', value: 'yes' },
                { label: 'Không', value: 'no' },
              ]}
              required
              value={reuseDemand}
            />
            {reuseDemand === 'yes' ? <ReportWaterReuseOptions /> : null}
          </ReportSubsection>

          <ReportActionBar
            backHref={REPORT_STEP_HREFS['environment-eco-industrial'] as Route}
            continueLabel="Tiếp tục"
            isPending={isPending}
          />
        </ReportStepForm>
      </FormProvider>
    </ReportFormShell>
  );
}
