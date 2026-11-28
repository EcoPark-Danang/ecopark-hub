'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  FormProvider,
  useFieldArray,
  useForm,
  useWatch,
} from 'react-hook-form';

import { Input } from '@/components/ui/input';

import { ReportDevAutofillBar } from '../dev/ReportDevAutofillBar';
import { generateStep5Sample } from '../dev/report-sample-generator';
import { useReportStep } from '../hooks/useReportStep';
import { reportStepHref } from '../report-form-helpers';
import { type FormDefaults, asFormDefaults } from '../report-section-values';
import {
  type ByproductExchangeReportValues,
  byproductExchangeReportSchema,
  fromStep5Section,
  toStep5Payload,
} from '../schemas/report-step-byproduct-exchange';
import type { ReportStepContext } from '../types/report-form';
import {
  ReportDemandTable,
  ReportExchangePartnersTable,
} from './ReportExchangeTables';
import {
  ReportActionBar,
  ReportCheckboxGroup,
  ReportRadioGroup,
  ReportSection,
} from './ReportFormPrimitives';
import { ReportFormShell } from './ReportFormShell';
import { ReportStepForm } from './ReportStepLayout';
import { ReportTextareaField } from './ReportTextareaField';

const DEFAULT_VALUES: FormDefaults<ByproductExchangeReportValues> = {
  hasExchanged: 'yes',
  exchangePartners: [],
  demandRows: [],
  barriers: [],
  barrierOther: '',
  barrierNotes: '',
  sharePublic: true,
  platformFeatures: [],
  platformFeatureOther: '',
};

export function Step5ByproductExchange({
  report,
}: {
  report: ReportStepContext;
}) {
  const form = useForm<ByproductExchangeReportValues>({
    defaultValues: asFormDefaults(
      fromStep5Section(DEFAULT_VALUES, report.section),
    ),
    mode: 'onBlur',
    resolver: zodResolver(byproductExchangeReportSchema),
  });
  const step = useReportStep({
    report,
    stepKey: 'byproduct-exchange',
    form,
    toPayload: toStep5Payload,
  });
  const partners = useFieldArray({
    control: form.control,
    name: 'exchangePartners',
  });
  const demands = useFieldArray({ control: form.control, name: 'demandRows' });
  const hasExchanged = useWatch({
    control: form.control,
    name: 'hasExchanged',
  });
  const sharePublic = useWatch({ control: form.control, name: 'sharePublic' });
  const barriers = useWatch({ control: form.control, name: 'barriers' }) ?? [];
  const features =
    useWatch({ control: form.control, name: 'platformFeatures' }) ?? [];

  return (
    <ReportFormShell
      completedSteps={report.completedSteps}
      currentStep="byproduct-exchange"
      description="Hiện trạng trao đổi phụ phẩm và cộng sinh công nghiệp trong KCN."
      devTools={
        <ReportDevAutofillBar
          disabled={step.isCompleting || step.isSavingDraft}
          onFillCurrentStep={() => step.resetForm(generateStep5Sample())}
          onVersionChange={step.setVersion}
          reportId={report.reportId}
          stepKey="byproduct-exchange"
          version={step.version}
        />
      }
      title="Báo Cáo Hiện Trạng Môi Trường & Xử Lý Chất Thải Doanh Nghiệp"
    >
      <FormProvider {...form}>
        <ReportStepForm key={step.formResetKey} onSubmit={step.complete}>
          <ReportSection title="1. Trao đổi phụ phẩm trong KCN">
            <ReportRadioGroup
              label="Doanh nghiệp đã từng trao đổi phụ phẩm / CTR với đơn vị khác trong KCN?"
              name="hasExchanged"
              onChange={(value) =>
                form.setValue(
                  'hasExchanged',
                  value as ByproductExchangeReportValues['hasExchanged'],
                )
              }
              options={[
                { label: 'Chưa thực hiện', value: 'no' },
                { label: 'Đã và đang trao đổi', value: 'yes' },
              ]}
              value={hasExchanged}
            />
            {hasExchanged === 'yes' ? (
              <ReportExchangePartnersTable
                appendPartner={partners.append}
                control={form.control}
                partnerFields={partners.fields}
                register={form.register}
                removePartner={partners.remove}
              />
            ) : null}
          </ReportSection>
          <ReportSection title="2. Nhu cầu nhận nguyên liệu thứ cấp của DN">
            <ReportDemandTable
              appendDemand={demands.append}
              demandFields={demands.fields}
              register={form.register}
              removeDemand={demands.remove}
            />
          </ReportSection>
          <ReportSection title="3. Đánh giá trở ngại & rào cản">
            <ReportCheckboxGroup
              label="Các rào cản khi tham gia trao đổi phế phẩm"
              onChange={(value) =>
                form.setValue(
                  'barriers',
                  value as ByproductExchangeReportValues['barriers'],
                )
              }
              options={[
                { label: 'Rào cản Pháp lý & Thủ tục', value: 'legal' },
                { label: 'Kỹ thuật & Tiêu chuẩn chất lượng', value: 'quality' },
                { label: 'Chi phí Logistics & lưu kho', value: 'logistics' },
                { label: 'Thiếu thông tin kết nối Cung - Cầu', value: 'data' },
                { label: 'Khác:', value: 'other' },
              ]}
              renderAddon={(value) =>
                value === 'other' ? (
                  <Input
                    aria-label="Rào cản khác"
                    className="h-8 flex-1"
                    placeholder="Ghi rõ rào cản khác..."
                    {...form.register('barrierOther')}
                  />
                ) : null
              }
              value={barriers}
            />
            <ReportTextareaField<ByproductExchangeReportValues>
              label="Làm rõ ý kiến đề xuất & Giải pháp tháo gỡ cụ thể"
              name="barrierNotes"
              placeholder="Kính đề xuất Ban quản lý..."
            />
          </ReportSection>
          <ReportSection title="4. Sẵn sàng chia sẻ dữ liệu & mạng lưới cộng sinh">
            <label className="flex items-center justify-between gap-4 rounded-lg bg-emerald-50 p-3 text-sm">
              <span>
                Sẵn sàng chia sẻ công khai dữ liệu Cung - Cầu lên Sàn Giao Dịch
                Tuần Hoàn KCN Đà Nẵng
              </span>
              <input
                aria-label="Sẵn sàng chia sẻ dữ liệu"
                checked={sharePublic}
                className="size-4 accent-emerald-600"
                onChange={(event) =>
                  form.setValue('sharePublic', event.target.checked)
                }
                type="checkbox"
              />
            </label>
            <ReportCheckboxGroup
              label="Các tính năng nền tảng mong muốn được hỗ trợ"
              onChange={(value) =>
                form.setValue(
                  'platformFeatures',
                  value as ByproductExchangeReportValues['platformFeatures'],
                )
              }
              options={[
                {
                  label: 'Gợi ý đối tác tự động (Smart Matching)',
                  value: 'matching',
                },
                { label: 'Bảng giá thị trường phế phẩm', value: 'pricing' },
                { label: 'Báo cáo cắt giảm phát thải CO₂', value: 'ghg' },
                {
                  label: 'e-Manifest & truy xuất nguồn gốc',
                  value: 'manifest',
                },
                { label: 'Khác:', value: 'other' },
              ]}
              renderAddon={(value) =>
                value === 'other' ? (
                  <Input
                    aria-label="Tính năng khác"
                    className="h-8 flex-1"
                    placeholder="Ghi rõ tính năng mong muốn khác..."
                    {...form.register('platformFeatureOther')}
                  />
                ) : null
              }
              value={features}
            />
          </ReportSection>
          <ReportActionBar
            backHref={reportStepHref('solid-waste', report.reportId)}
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
