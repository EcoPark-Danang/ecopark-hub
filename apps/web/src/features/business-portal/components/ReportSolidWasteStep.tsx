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
  type SolidWasteReportValues,
  solidWasteReportSchema,
} from '../schemas/report-step-solid-waste';
import {
  ReportActionBar,
  ReportRadioGroup,
  ReportSection,
} from './ReportFormPrimitives';
import { ReportFormShell } from './ReportFormShell';
import { ReportNumberField } from './ReportNumberField';
import { ReportSolidWasteTables } from './ReportSolidWasteTables';
import { ReportStepForm, ReportStepHeader } from './ReportStepLayout';
import { ReportTextField } from './ReportTextField';

const DEFAULT_VALUES: SolidWasteReportValues = {
  ordinaryWaste: 14250,
  hazardousWaste: 680,
  byproductWaste: 2100,
  ordinaryRows: [
    {
      category: 'Thức ăn thừa căn tin',
      amount: 1200,
      handling: 'Hợp đồng ủ compost vi sinh',
    },
    {
      category: 'Nhựa PET / HDPE thanh lý',
      amount: 2800,
      handling: 'Phân loại nguồn, bán phế liệu định kỳ',
    },
  ],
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
  ordinaryArea: 120,
  hazardousArea: 45,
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

export function ReportSolidWasteStep() {
  const { continueToNextStep, isPending, isSaving, saveDraft, saved } =
    useReportActions(REPORT_STEP_HREFS.compliance);
  const form = useForm<SolidWasteReportValues>({
    defaultValues: DEFAULT_VALUES,
    mode: 'onBlur',
    resolver: zodResolver(solidWasteReportSchema),
  });
  const ordinary = useFieldArray({
    control: form.control,
    name: 'ordinaryRows',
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
        'general',
        'materials',
        'energy',
        'water',
        'wastewater',
        'emissions',
      ]}
      currentStep="waste"
      description="Thu thập khối lượng, phân loại, lưu giữ và phương thức xử lý chất thải rắn của doanh nghiệp."
      footer={
        <p className="text-xs leading-relaxed text-slate-500">
          Số liệu nên được tổng hợp trung bình trong 12 tháng hoạt động gần
          nhất.
        </p>
      }
      title="Phiếu Khảo Sát Chuyển Đổi KCN Sinh Thái 2026"
    >
      <ReportStepHeader
        eyebrow="Bước 7 / 9 · Quản lý CTR"
        title="Quản Lý &amp; Xử Lý Chất Thải Rắn"
      />
      <FormProvider {...form}>
        <ReportStepForm onSubmit={form.handleSubmit(continueToNextStep)}>
          <ReportSection title="Tổng lượng chất thải rắn phát sinh trung bình / tháng">
            <div className="grid gap-4 sm:grid-cols-3">
              <ReportNumberField<SolidWasteReportValues>
                label="Chất thải rắn thông thường"
                name="ordinaryWaste"
                required
                unit="kg / tháng"
              />
              <ReportNumberField<SolidWasteReportValues>
                label="Chất thải rắn nguy hại"
                name="hazardousWaste"
                required
                unit="kg / tháng"
              />
              <ReportNumberField<SolidWasteReportValues>
                label="Phụ phẩm / CTR khác"
                name="byproductWaste"
                unit="kg / tháng"
              />
            </div>
          </ReportSection>
          <ReportSection title="Bảng kê chất thải & thiết bị lưu giữ">
            <ReportSolidWasteTables
              appendEquipment={equipment.append}
              appendHazardous={hazardous.append}
              appendOrdinary={ordinary.append}
              equipmentFields={equipment.fields}
              hazardousFields={hazardous.fields}
              ordinaryFields={ordinary.fields}
              register={form.register}
              removeEquipment={equipment.remove}
              removeHazardous={hazardous.remove}
              removeOrdinary={ordinary.remove}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <ReportNumberField<SolidWasteReportValues>
                label="Diện tích kho CTR thông thường"
                name="ordinaryArea"
                unit="m²"
              />
              <ReportNumberField<SolidWasteReportValues>
                label="Diện tích kho CTR nguy hại"
                name="hazardousArea"
                unit="m²"
              />
            </div>
          </ReportSection>
          <ReportSection title="Hợp đồng thu gom, vận chuyển và bàn giao">
            <div className="space-y-5">
              <div className="space-y-3">
                <ReportRadioGroup
                  label="CTR thông thường - tình trạng hợp đồng"
                  name="ordinaryContract"
                  onChange={(value) =>
                    form.setValue(
                      'ordinaryContract',
                      value as SolidWasteReportValues['ordinaryContract'],
                    )
                  }
                  options={[
                    { label: 'Đã thực hiện ký kết', value: 'signed' },
                    { label: 'Chưa thực hiện', value: 'not_signed' },
                  ]}
                  value={ordinaryContract}
                />
                <ReportTextField<SolidWasteReportValues>
                  label="Tên đơn vị thu gom / tiếp nhận"
                  name="ordinaryCollector"
                />
                <ReportTextField<SolidWasteReportValues>
                  label="Tần suất thu gom định kỳ"
                  name="ordinaryFrequency"
                />
              </div>
              <div className="space-y-3 border-t pt-4">
                <ReportRadioGroup
                  label="CTR nguy hại - tình trạng hợp đồng"
                  name="hazardousContract"
                  onChange={(value) =>
                    form.setValue(
                      'hazardousContract',
                      value as SolidWasteReportValues['hazardousContract'],
                    )
                  }
                  options={[
                    { label: 'Đã thực hiện ký kết', value: 'signed' },
                    { label: 'Chưa thực hiện', value: 'not_signed' },
                  ]}
                  value={hazardousContract}
                />
                <ReportTextField<SolidWasteReportValues>
                  label="Tên đơn vị thu gom có thẩm quyền"
                  name="hazardousCollector"
                />
                <ReportTextField<SolidWasteReportValues>
                  label="Tần suất thu gom & bàn giao"
                  name="hazardousFrequency"
                />
              </div>
            </div>
          </ReportSection>
          {saved ? (
            <p className="text-sm text-emerald-700" role="status">
              Đã lưu bước 7 trên giao diện
            </p>
          ) : null}
          <ReportActionBar
            backHref={REPORT_STEP_HREFS.emissions as Route}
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
