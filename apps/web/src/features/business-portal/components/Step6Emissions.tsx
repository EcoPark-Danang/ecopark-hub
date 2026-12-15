'use client';

import { type FormEvent, useState, useTransition } from 'react';

import type { Route } from 'next';
import { useRouter } from 'next/navigation';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  FormProvider,
  useFieldArray,
  useForm,
  useFormState,
  useWatch,
} from 'react-hook-form';
import { toast } from 'sonner';

import { REPORT_STEP_KEYS } from '@ecopark-hub/api-contract';

import { Input } from '@/components/ui/input';
import { toUserError } from '@/lib/api/error-presentation';
import { ApiError } from '@/lib/api/errors';

import { submitReport } from '../api/report-steps.api';
import { ReportDevAutofillBar } from '../dev/ReportDevAutofillBar';
import { generateStep6Sample } from '../dev/report-sample-generator';
import { useReportStep } from '../hooks/useReportStep';
import {
  REPORT_HISTORY_HREF,
  firstIssueStep,
  reportStepHref,
} from '../report-form-helpers';
import { type FormDefaults, asFormDefaults } from '../report-section-values';
import {
  type EmissionsReportValues,
  emissionsReportSchema,
  fromEmissionsSection,
  toEmissionsPayload,
} from '../schemas/report-step-emissions';
import type { ReportStepContext } from '../types/report-form';
import { ReportEmissionsTable } from './ReportEmissionsTable';
import {
  ReportActionBar,
  ReportCheckboxGroup,
  ReportInfoAlert,
  ReportRadioGroup,
  ReportSection,
} from './ReportFormPrimitives';
import { ReportFormShell } from './ReportFormShell';
import { ReportNumberField } from './ReportNumberField';
import { ReportStepForm } from './ReportStepLayout';
import { ReportSubmitConfirmDialog } from './ReportSubmitConfirmDialog';
import { ReportTextField } from './ReportTextField';

const DEFAULT_VALUES: FormDefaults<EmissionsReportValues> = {
  hasEmission: 'yes',
  emissionSources: [],
  otherSource: '',
  totalFlow: undefined,
  pollutants: [{ parameter: '', concentration: undefined }],
  treatmentStatus: 'has_system',
  treatmentTechnology: '',
  treatmentEfficiency: undefined,
  treatmentCost: undefined,
  ghgStatus: 'done',
  ghgTotal: undefined,
  solutions: [],
  otherSolution: '',
  reductionPotential: undefined,
};

const DIRTY_OPTIONS = { shouldDirty: true } as const;

export function Step6Emissions({ report }: { report: ReportStepContext }) {
  const router = useRouter();
  const [isSubmitting, startSubmitting] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [completedSteps, setCompletedSteps] = useState(report.completedSteps);
  const form = useForm<EmissionsReportValues>({
    defaultValues: asFormDefaults(
      fromEmissionsSection(DEFAULT_VALUES, report.section),
    ),
    mode: 'onBlur',
    resolver: zodResolver(emissionsReportSchema),
  });
  const { isDirty } = useFormState({ control: form.control });
  // Step 6 saves via complete when draft or edited, then asks to submit (contract 4.6).
  const step = useReportStep({
    report,
    stepKey: 'emissions',
    form,
    toPayload: toEmissionsPayload,
    onCompleted: (detail) => {
      setCompletedSteps((current) =>
        Array.isArray(detail.completedSteps)
          ? detail.completedSteps
          : current.includes('emissions')
            ? current
            : [...current, 'emissions'],
      );
      setConfirmOpen(true);
    },
  });
  const isStepCompleted = step.stepStatus === 'completed';
  const needsSaveBeforeSubmit = !isStepCompleted || isDirty;
  const continueLabel = !isStepCompleted
    ? 'Hoàn tất & Nộp báo cáo'
    : isDirty
      ? 'Lưu & Nộp báo cáo'
      : 'Nộp báo cáo';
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

  // Cancelling the dialog keeps the report as a draft with all six steps
  // completed; it can be submitted later (contract 4.6).
  const handleSubmitError = (error: unknown) => {
    setConfirmOpen(false);
    if (!(error instanceof ApiError)) {
      toast.error(toUserError(error, 'form').message);
      return;
    }

    if (error.code === 'REPORT_EDIT_CONFLICT') {
      toast.error(`${error.message} Đang tải lại dữ liệu mới nhất.`);
      router.refresh();
      return;
    }

    const issueStep = firstIssueStep(error.details?.issues ?? []);
    if (
      (error.code === 'REPORT_NOT_READY' ||
        error.code === 'VALIDATION_ERROR') &&
      issueStep
    ) {
      toast.error(
        `${error.message} Vui lòng kiểm tra lại bước ${REPORT_STEP_KEYS.indexOf(issueStep) + 1}.`,
      );
      router.push(reportStepHref(issueStep, report.reportId));
      return;
    }

    toast.error(toUserError(error, 'form').message);
  };

  const submitCompletedReport = () => {
    startSubmitting(async () => {
      try {
        await submitReport({
          reportId: report.reportId,
          version: step.version,
        });
      } catch (error) {
        handleSubmitError(error);
        return;
      }
      setConfirmOpen(false);
      toast.success('Đã nộp báo cáo thành công');
      router.push(REPORT_HISTORY_HREF as Route);
    });
  };

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (!needsSaveBeforeSubmit) {
      event.preventDefault();
      setConfirmOpen(true);
      return;
    }
    void step.complete(event);
  };

  const statusAlert = isStepCompleted ? (
    <ReportInfoAlert>
      {isDirty ? (
        <>
          Bạn có thay đổi chưa lưu ở bước 6. Bấm{' '}
          <strong>Lưu &amp; Nộp báo cáo</strong> để cập nhật bước 6 trước khi
          nộp.
        </>
      ) : (
        <>
          Báo cáo đã hoàn thành đủ 6 bước và sẵn sàng nộp. Bạn có thể kiểm tra
          lại thông tin hoặc bấm <strong>Nộp báo cáo</strong> ngay.
        </>
      )}
    </ReportInfoAlert>
  ) : undefined;

  return (
    <ReportFormShell
      alert={statusAlert}
      completedSteps={completedSteps}
      currentStep="emissions"
      description="Hiện trạng phát sinh khí thải và giải pháp giảm phát thải khí nhà kính."
      devTools={
        <ReportDevAutofillBar
          disabled={step.isCompleting || step.isSavingDraft || isSubmitting}
          onFillCurrentStep={() => step.resetForm(generateStep6Sample())}
          onVersionChange={step.setVersion}
          reportId={report.reportId}
          stepKey="emissions"
          version={step.version}
        />
      }
      title="Báo Cáo Hiện Trạng Môi Trường & Xử Lý Chất Thải Doanh Nghiệp"
    >
      <FormProvider {...form}>
        <ReportStepForm key={step.formResetKey} onSubmit={handleFormSubmit}>
          <ReportSection title="1. Nguồn phát sinh & quy mô khí thải">
            <ReportRadioGroup
              label="Doanh nghiệp có phát sinh khí thải trong quá trình sản xuất không?"
              name="hasEmission"
              onChange={(value) =>
                form.setValue(
                  'hasEmission',
                  value as EmissionsReportValues['hasEmission'],
                  DIRTY_OPTIONS,
                )
              }
              options={[
                { label: 'Có phát sinh khí thải', value: 'yes' },
                { label: 'Không phát sinh', value: 'no' },
              ]}
              required
              value={hasEmission}
            />
            {hasEmission === 'yes' ? (
              <>
                <ReportCheckboxGroup
                  label="Nguồn phát sinh khí thải thực tế tại nhà máy"
                  onChange={(value) => {
                    const next =
                      value as EmissionsReportValues['emissionSources'];
                    form.setValue('emissionSources', next, DIRTY_OPTIONS);
                    if (!next.includes('other')) {
                      form.setValue('otherSource', '', DIRTY_OPTIONS);
                    }
                  }}
                  options={[
                    { label: 'Lò hơi', value: 'boiler' },
                    { label: 'Đốt nhiên liệu', value: 'fuel_combustion' },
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
                  <ReportNumberField<EmissionsReportValues>
                    label="Ước tính lưu lượng khí thải tổng"
                    name="totalFlow"
                    step="any"
                    unit="Nm³/h"
                  />
                </div>
              </>
            ) : null}
          </ReportSection>
          {hasEmission === 'yes' ? (
            <>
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
                    const next =
                      value as EmissionsReportValues['treatmentStatus'];
                    form.setValue('treatmentStatus', next, DIRTY_OPTIONS);
                    if (next !== 'has_system') {
                      form.setValue('treatmentTechnology', '', DIRTY_OPTIONS);
                      form.setValue(
                        'treatmentEfficiency',
                        undefined,
                        DIRTY_OPTIONS,
                      );
                      form.setValue('treatmentCost', undefined, DIRTY_OPTIONS);
                      form.clearErrors([
                        'treatmentEfficiency',
                        'treatmentCost',
                      ]);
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
                      step="0.01"
                      unit="%"
                    />
                    <ReportNumberField<EmissionsReportValues>
                      label="Chi phí vận hành"
                      name="treatmentCost"
                      step="0.01"
                      unit="tr.đ/tháng"
                    />
                  </div>
                ) : null}
                <ReportRadioGroup
                  label="Doanh nghiệp đã tính toán phát thải khí nhà kính (tCO₂e) tương đương chưa?"
                  name="ghgStatus"
                  onChange={(value) => {
                    const next = value as EmissionsReportValues['ghgStatus'];
                    form.setValue('ghgStatus', next, DIRTY_OPTIONS);
                    if (next !== 'done') {
                      form.setValue('ghgTotal', undefined, DIRTY_OPTIONS);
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
                    <ReportNumberField<EmissionsReportValues>
                      label="Tổng ước tính (tấn CO₂ tương đương/năm)"
                      name="ghgTotal"
                      step="any"
                      unit="tCO₂e/năm"
                    />
                  </div>
                ) : null}
              </ReportSection>
              <ReportSection title="3. Giải pháp giảm thiểu & tiềm năng giảm phát thải">
                <ReportCheckboxGroup
                  label="Giải pháp đã hoặc đang áp dụng"
                  onChange={(value) => {
                    const selected =
                      value as EmissionsReportValues['solutions'];
                    const justSelectedNone =
                      selected.includes('none') && !solutions.includes('none');
                    const next: EmissionsReportValues['solutions'] =
                      justSelectedNone
                        ? ['none']
                        : selected.filter((item) => item !== 'none');
                    form.setValue('solutions', next, DIRTY_OPTIONS);
                    if (next.includes('none')) {
                      form.setValue(
                        'reductionPotential',
                        undefined,
                        DIRTY_OPTIONS,
                      );
                      form.clearErrors('reductionPotential');
                    }
                    if (!next.includes('other')) {
                      form.setValue('otherSolution', '', DIRTY_OPTIONS);
                    }
                  }}
                  options={[
                    { label: 'Tiết kiệm năng lượng', value: 'energy_saving' },
                    { label: 'Tái sử dụng nhiệt', value: 'heat_reuse' },
                    { label: 'Năng lượng tái tạo', value: 'renewable_energy' },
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
                      step="0.01"
                      unit="% ước tính"
                    />
                  </div>
                )}
              </ReportSection>
            </>
          ) : null}
          <ReportActionBar
            backHref={reportStepHref('byproduct-exchange', report.reportId)}
            continueLabel={continueLabel}
            isPending={step.isCompleting || isSubmitting}
            isSavingDraft={step.isSavingDraft}
            {...(step.canSaveDraft ? { onSaveDraft: step.saveDraft } : {})}
          />
        </ReportStepForm>
      </FormProvider>
      <ReportSubmitConfirmDialog
        isPending={isSubmitting}
        onConfirmAction={submitCompletedReport}
        onOpenChangeAction={setConfirmOpen}
        open={confirmOpen}
      />
    </ReportFormShell>
  );
}
