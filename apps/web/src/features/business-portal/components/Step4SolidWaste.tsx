'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  FormProvider,
  useFieldArray,
  useForm,
  useWatch,
} from 'react-hook-form';

import { ReportDevAutofillBar } from '../dev/ReportDevAutofillBar';
import { generateStep4Sample } from '../dev/report-sample-generator';
import { useReportStep } from '../hooks/useReportStep';
import { reportStepHref } from '../report-form-helpers';
import { type FormDefaults, asFormDefaults } from '../report-section-values';
import {
  ORDINARY_WASTE_GROUPS,
  type Step4SolidWasteValues,
  fromStep4Section,
  step4SolidWasteSchema,
  toStep4Payload,
} from '../schemas/step4-solid-waste';
import type { ReportStepContext } from '../types/report-form';
import {
  ReportActionBar,
  ReportRadioGroup,
  ReportSection,
} from './ReportFormPrimitives';
import { ReportFormShell } from './ReportFormShell';
import { ReportNumberField } from './ReportNumberField';
import { ReportStepForm } from './ReportStepLayout';
import { ReportTextField } from './ReportTextField';
import {
  EquipmentTable,
  HazardousTable,
  OrdinaryGroupTable,
} from './Step4WasteTables';

const DEFAULT_VALUES: FormDefaults<Step4SolidWasteValues> = {
  ordinaryWaste: undefined,
  hazardousWaste: undefined,
  byproductWaste: undefined,
  ordinaryGroups: {
    organic: { rows: [] },
    recyclable: { rows: [] },
    productionScrap: { rows: [] },
    other: { rows: [] },
  },
  hazardousRows: [],
  storageArea: undefined,
  equipment: [],
  ordinaryContract: 'signed',
  ordinaryCollector: '',
  ordinaryFrequency: '',
  hazardousContract: 'signed',
  hazardousCollector: '',
  hazardousFrequency: '',
};

export function Step4SolidWaste({ report }: { report: ReportStepContext }) {
  const form = useForm<Step4SolidWasteValues>({
    defaultValues: asFormDefaults(
      fromStep4Section(DEFAULT_VALUES, report.section),
    ),
    mode: 'onBlur',
    resolver: zodResolver(step4SolidWasteSchema),
  });
  const step = useReportStep({
    report,
    stepKey: 'solid-waste',
    form,
    toPayload: toStep4Payload,
  });
  const hazardous = useFieldArray({
    control: form.control,
    name: 'hazardousRows',
  });
  const equipment = useFieldArray({ control: form.control, name: 'equipment' });
  const ordinaryContract = useWatch({
    control: form.control,
    name: 'ordinaryContract',
  });
  const hazardousContract = useWatch({
    control: form.control,
    name: 'hazardousContract',
  });

  return (
    <ReportFormShell
      completedSteps={report.completedSteps}
      currentStep="solid-waste"
      description="Hiện trạng phát sinh, phân loại và xử lý chất thải rắn."
      devTools={
        <ReportDevAutofillBar
          disabled={step.isCompleting || step.isSavingDraft}
          onFillCurrentStep={() => step.resetForm(generateStep4Sample())}
          onVersionChange={step.setVersion}
          reportId={report.reportId}
          stepKey="solid-waste"
          version={step.version}
        />
      }
      title="Báo Cáo Hiện Trạng Môi Trường & Xử Lý Chất Thải Doanh Nghiệp"
    >
      <FormProvider {...form}>
        <ReportStepForm key={step.formResetKey} onSubmit={step.complete}>
          <ReportSection title="1. Tổng lượng chất thải rắn phát sinh trung bình / tháng">
            <div className="grid gap-4 sm:grid-cols-3">
              <ReportNumberField<Step4SolidWasteValues>
                label="Chất thải rắn thông thường"
                name="ordinaryWaste"
                step="0.01"
                unit="tấn / tháng"
              />
              <ReportNumberField<Step4SolidWasteValues>
                label="Chất thải rắn nguy hại"
                name="hazardousWaste"
                step="0.01"
                unit="tấn / tháng"
              />
              <ReportNumberField<Step4SolidWasteValues>
                label="Phụ phẩm / CTR khác"
                name="byproductWaste"
                step="0.01"
                unit="tấn / tháng"
              />
            </div>
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-800">
                Bảng kê chất thải rắn thông thường điển hình
              </h3>
              <div className="ml-4 space-y-5 sm:ml-6">
                {ORDINARY_WASTE_GROUPS.map((group) => (
                  <OrdinaryGroupTable
                    groupKey={group.key}
                    key={group.key}
                    title={group.label}
                  />
                ))}
              </div>
            </div>
            <HazardousTable
              append={hazardous.append}
              fields={hazardous.fields}
              register={form.register}
              remove={hazardous.remove}
            />
          </ReportSection>
          <ReportSection title="2. Hiện trạng lưu trữ chất thải rắn">
            <ReportNumberField<Step4SolidWasteValues>
              label="Diện tích khu vực lưu giữ"
              name="storageArea"
              step="0.01"
              unit="m²"
            />
            <EquipmentTable
              append={equipment.append}
              fields={equipment.fields}
              register={form.register}
              remove={equipment.remove}
            />
          </ReportSection>
          <ReportSection title="3. Hiện trạng thu gom, vận chuyển và bàn giao">
            <div className="space-y-5">
              <div className="space-y-3">
                <ReportRadioGroup
                  label="Thu gom & vận chuyển CTR thông thường"
                  name="ordinaryContract"
                  onChange={(value) =>
                    form.setValue(
                      'ordinaryContract',
                      value as Step4SolidWasteValues['ordinaryContract'],
                    )
                  }
                  options={[
                    { label: 'Đã thực hiện', value: 'signed' },
                    { label: 'Chưa thực hiện', value: 'not_signed' },
                  ]}
                  value={ordinaryContract}
                />
                {ordinaryContract === 'signed' ? (
                  <div className="ml-4 space-y-3 sm:ml-6">
                    <ReportTextField<Step4SolidWasteValues>
                      label="Tên đơn vị thu gom / tiếp nhận"
                      name="ordinaryCollector"
                    />
                    <ReportTextField<Step4SolidWasteValues>
                      label="Tần suất thu gom định kỳ"
                      name="ordinaryFrequency"
                    />
                  </div>
                ) : null}
              </div>
              <div className="space-y-3 border-t pt-4">
                <ReportRadioGroup
                  label="Thu gom & vận chuyển CTR nguy hại"
                  name="hazardousContract"
                  onChange={(value) =>
                    form.setValue(
                      'hazardousContract',
                      value as Step4SolidWasteValues['hazardousContract'],
                    )
                  }
                  options={[
                    { label: 'Đã thực hiện', value: 'signed' },
                    { label: 'Chưa thực hiện', value: 'not_signed' },
                  ]}
                  value={hazardousContract}
                />
                {hazardousContract === 'signed' ? (
                  <div className="ml-4 space-y-3 sm:ml-6">
                    <ReportTextField<Step4SolidWasteValues>
                      label="Tên đơn vị thu gom có thẩm quyền"
                      name="hazardousCollector"
                    />
                    <ReportTextField<Step4SolidWasteValues>
                      label="Tần suất thu gom & bàn giao"
                      name="hazardousFrequency"
                    />
                  </div>
                ) : null}
              </div>
            </div>
          </ReportSection>
          <ReportActionBar
            backHref={reportStepHref('wastewater-reuse', report.reportId)}
            continueLabel="Tiếp tục"
            isPending={step.isCompleting}
            isSavingDraft={step.isSavingDraft}
            {...(step.canSaveDraft ? { onSaveDraft: step.saveDraft } : {})}
          />
        </ReportStepForm>
      </FormProvider>
    </ReportFormShell>
  );
}
