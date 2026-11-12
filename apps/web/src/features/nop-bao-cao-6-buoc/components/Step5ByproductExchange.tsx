'use client';

import type { Route } from 'next';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  FormProvider,
  useFieldArray,
  useForm,
  useWatch,
} from 'react-hook-form';

import { Input } from '@/components/ui/input';
import {
  ReportDemandTable,
  ReportExchangePartnersTable,
} from '@/features/business-portal/components/ReportExchangeTables';
import {
  ReportActionBar,
  ReportCheckboxGroup,
  ReportRadioGroup,
  ReportSection,
} from '@/features/business-portal/components/ReportFormPrimitives';
import { ReportStepForm } from '@/features/business-portal/components/ReportStepLayout';
import { ReportTextareaField } from '@/features/business-portal/components/ReportTextareaField';
import {
  type ByproductExchangeReportValues,
  byproductExchangeReportSchema,
} from '@/features/business-portal/schemas/report-step-byproduct-exchange';

import { useReportActions } from '../hooks/useReportActions';
import { REPORT_STEP_HREFS } from '../report-form-helpers';
import { ReportFormShell } from './ReportFormShell';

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
  barrierOther: '',
  barrierNotes: '',
  sharePublic: true,
  platformFeatures: ['matching', 'pricing', 'ghg'],
  platformFeatureOther: '',
};

export function Step5ByproductExchange() {
  const { continueToNextStep, isPending } = useReportActions(
    REPORT_STEP_HREFS.emissions,
  );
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
        'general-production',
        'environment-eco-industrial',
        'wastewater-reuse',
        'solid-waste',
      ]}
      currentStep="byproduct-exchange"
      description="Hiện trạng trao đổi phụ phẩm và cộng sinh công nghiệp trong KCN."
      title="Báo Cáo Hiện Trạng Môi Trường & Xử Lý Chất Thải Doanh Nghiệp"
    >
      <FormProvider {...form}>
        <ReportStepForm onSubmit={form.handleSubmit(continueToNextStep)}>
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
              showTitle={false}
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
            backHref={REPORT_STEP_HREFS['solid-waste'] as Route}
            continueLabel="Tiếp tục"
            isPending={isPending}
          />
        </ReportStepForm>
      </FormProvider>
    </ReportFormShell>
  );
}
