'use client';

import type { Route } from 'next';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  FormProvider,
  useFieldArray,
  useForm,
  useWatch,
} from 'react-hook-form';

import {
  ReportActionBar,
  ReportRadioGroup,
  ReportSection,
} from '@/features/business-portal/components/ReportFormPrimitives';
import { ReportNumberField } from '@/features/business-portal/components/ReportNumberField';
import { ReportStepForm } from '@/features/business-portal/components/ReportStepLayout';
import { ReportTextField } from '@/features/business-portal/components/ReportTextField';

import { useReportActions } from '../hooks/useReportActions';
import { REPORT_STEP_HREFS } from '../report-form-helpers';
import {
  ORDINARY_WASTE_GROUPS,
  type Step4SolidWasteValues,
  step4SolidWasteSchema,
} from '../schemas/step4-solid-waste';
import { ReportFormShell } from './ReportFormShell';
import {
  EquipmentTable,
  HazardousTable,
  OrdinaryGroupTable,
} from './Step4WasteTables';

const DEFAULT_VALUES: Step4SolidWasteValues = {
  ordinaryWaste: 14250,
  hazardousWaste: 680,
  byproductWaste: 2100,
  ordinaryGroups: {
    organic: {
      rows: [
        {
          category: 'Thức ăn thừa căn tin',
          amount: 1200,
          handling: 'Hợp đồng ủ compost vi sinh',
        },
      ],
    },
    recyclable: {
      rows: [
        {
          category: 'Nhựa PET / HDPE thanh lý',
          amount: 2800,
          handling: 'Phân loại nguồn, bán phế liệu định kỳ',
        },
      ],
    },
    productionScrap: { rows: [] },
    other: { rows: [] },
  },
  hazardousRows: [
    {
      category: 'Kim loại có dính dầu mỡ',
      amount: 180,
      handling: 'Chuyển giao đơn vị có giấy phép xử lý',
    },
    {
      category: 'Giẻ lau nhiễm dầu/hóa chất',
      amount: 65,
      handling: 'Lưu giữ trong thùng kín dán nhãn CTNH',
    },
  ],
  storageArea: 165,
  equipment: [
    {
      name: 'Thùng rác 360 lít',
      ordinaryCount: 4,
      hazardousCount: 0,
      note: 'Trạm tập kết có nắp đậy kín',
    },
    {
      name: 'Thùng rác 240 lít',
      ordinaryCount: 18,
      hazardousCount: 6,
      note: 'Bố trí tại phân xưởng',
    },
  ],
  ordinaryContract: 'signed',
  ordinaryCollector: 'Công ty Cổ phần Môi trường Đô thị Đà Nẵng',
  ordinaryFrequency: 'Cách ngày (3 lần/tuần)',
  hazardousContract: 'signed',
  hazardousCollector: 'Công ty TNHH MTV Môi trường Công nghiệp Xanh Miền Trung',
  hazardousFrequency: '1 lần / quý (3 tháng/lần)',
};

export function Step4SolidWaste() {
  const { continueToNextStep, isPending } = useReportActions(
    REPORT_STEP_HREFS['byproduct-exchange'],
  );
  const form = useForm<Step4SolidWasteValues>({
    defaultValues: DEFAULT_VALUES,
    mode: 'onBlur',
    resolver: zodResolver(step4SolidWasteSchema),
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
      completedSteps={[
        'general-production',
        'environment-eco-industrial',
        'wastewater-reuse',
      ]}
      currentStep="solid-waste"
      description="Hiện trạng phát sinh, phân loại và xử lý chất thải rắn."
      title="Báo Cáo Hiện Trạng Môi Trường & Xử Lý Chất Thải Doanh Nghiệp"
    >
      <FormProvider {...form}>
        <ReportStepForm onSubmit={form.handleSubmit(continueToNextStep)}>
          <ReportSection title="1. Tổng lượng chất thải rắn phát sinh trung bình / tháng">
            <div className="grid gap-4 sm:grid-cols-3">
              <ReportNumberField<Step4SolidWasteValues>
                label="Chất thải rắn thông thường"
                name="ordinaryWaste"
                unit="tấn / tháng"
              />
              <ReportNumberField<Step4SolidWasteValues>
                label="Chất thải rắn nguy hại"
                name="hazardousWaste"
                unit="tấn / tháng"
              />
              <ReportNumberField<Step4SolidWasteValues>
                label="Phụ phẩm / CTR khác"
                name="byproductWaste"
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
            backHref={REPORT_STEP_HREFS['wastewater-reuse'] as Route}
            continueLabel="Tiếp tục"
            isPending={isPending}
          />
        </ReportStepForm>
      </FormProvider>
    </ReportFormShell>
  );
}
