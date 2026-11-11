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
  type ByproductExchangeReportValues,
  byproductExchangeReportSchema,
} from '../schemas/report-step-byproduct-exchange';
import { ReportExchangeTables } from './ReportExchangeTables';
import {
  ReportActionBar,
  ReportCheckboxGroup,
  ReportRadioGroup,
  ReportSection,
} from './ReportFormPrimitives';
import { ReportFormShell } from './ReportFormShell';
import { ReportStepForm, ReportStepHeader } from './ReportStepLayout';
import { ReportTextareaField } from './ReportTextareaField';

const DEFAULT_VALUES: ByproductExchangeReportValues = {
  hasExchanged: 'yes',
  exchangePartners: [
    {
      name: 'Công ty TNHH Cơ Khí Hoà Khánh',
      industry: 'Gia công cơ khí chính xác',
      volume: '14.5 tấn',
      frequency: 'Định kỳ hàng tuần',
      exchangeType: 'Mua bán thương mại',
    },
  ],
  demandRows: [
    {
      material: 'Kim loại & phôi vụn (sắt, nhôm, đồng)',
      purpose: 'Đúc phôi thô phục vụ xưởng luyện kim',
      requirement: '25.0 tấn/tháng - Không lẫn dầu mỡ',
    },
  ],
  barriers: ['legal', 'quality', 'data'],
  barrierNotes: '',
  sharePublic: true,
  platformFeatures: ['matching', 'pricing', 'ghg'],
};

export function ReportByproductExchangeStep() {
  const { continueToNextStep, isPending, isSaving, saveDraft, saved } =
    useReportActions(REPORT_STEP_HREFS.review);
  const form = useForm<ByproductExchangeReportValues>({
    defaultValues: DEFAULT_VALUES,
    mode: 'onBlur',
    resolver: zodResolver(byproductExchangeReportSchema),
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
      completedSteps={[
        'general',
        'materials',
        'energy',
        'water',
        'wastewater',
        'emissions',
        'waste',
      ]}
      currentStep="compliance"
      description="Thu thập mạng lưới tuần hoàn nguyên liệu thứ cấp và cơ hội cộng sinh công nghiệp trong KCN."
      footer={
        <p className="text-xs leading-relaxed text-slate-500">
          Thông tin kết nối chỉ được chia sẻ ở mức chủng loại và khối lượng danh
          nghĩa.
        </p>
      }
      title="Phiếu Khảo Sát Chuyển Đổi KCN Sinh Thái 2026"
    >
      <ReportStepHeader
        eyebrow="Bước 8 / 9 · Cộng sinh công nghiệp"
        title="Hiện Trạng Trao Đổi Chất Thải Rắn &amp; Phế Phẩm"
      />
      <FormProvider {...form}>
        <ReportStepForm onSubmit={form.handleSubmit(continueToNextStep)}>
          <ReportSection title="Trao đổi phụ phẩm trong KCN">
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
              <ReportExchangeTables
                appendDemand={demands.append}
                appendPartner={partners.append}
                demandFields={demands.fields}
                partnerFields={partners.fields}
                register={form.register}
                removeDemand={demands.remove}
                removePartner={partners.remove}
              />
            ) : null}
          </ReportSection>
          <ReportSection title="Đánh giá trở ngại & rào cản">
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
              ]}
              value={barriers}
            />
            <ReportTextareaField<ByproductExchangeReportValues>
              label="Làm rõ ý kiến đề xuất & Giải pháp tháo gỡ cụ thể"
              name="barrierNotes"
              placeholder="Kính đề xuất Ban quản lý..."
            />
          </ReportSection>
          <ReportSection title="Sẵn sàng chia sẻ dữ liệu & mạng lưới cộng sinh">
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
              ]}
              value={features}
            />
          </ReportSection>
          {saved ? (
            <p className="text-sm text-emerald-700" role="status">
              Đã lưu bước 8 trên giao diện
            </p>
          ) : null}
          <ReportActionBar
            backHref={REPORT_STEP_HREFS.waste as Route}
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
