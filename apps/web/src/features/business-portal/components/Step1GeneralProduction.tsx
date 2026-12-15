'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, FormProvider, useForm } from 'react-hook-form';

import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import { ReportDevAutofillBar } from '../dev/ReportDevAutofillBar';
import { generateStep1Sample } from '../dev/report-sample-generator';
import { useReportStep } from '../hooks/useReportStep';
import {
  INDUSTRIAL_PARK_OPTIONS,
  type Step1GeneralProductionValues,
  fromStep1Section,
  step1GeneralProductionSchema,
  toIndustrialParkOption,
  toStep1Payload,
} from '../schemas/step1-general-production';
import type { ReportStepContext } from '../types/report-form';
import {
  ReportActionBar,
  ReportFieldError,
  ReportFieldLabel,
  ReportFieldStack,
  ReportInfoAlert,
  ReportSection,
  ReportUnitInput,
} from './ReportFormPrimitives';
import { ReportFormShell } from './ReportFormShell';
import { ReportNumberField } from './ReportNumberField';
import { ReportStepForm } from './ReportStepLayout';
import { ReportTextField } from './ReportTextField';
import { ReportTextareaField } from './ReportTextareaField';

const DEFAULT_VALUES: Step1GeneralProductionValues = {
  businessName: '',
  taxCode: '',
  industrialPark: '',
  address: '',
  contactName: '',
  titleDepartment: '',
  phone: '',
  productionField: '',
  totalEmployees: 0,
  officialEmployees: 0,
  seasonalEmployees: undefined,
  otherEmployees: undefined,
  materials: '',
  capacityQuantity: 0,
  capacityUnit: '',
  cleanWaterSource: '',
  cleanWaterMonthly: 0,
  gridElectricityMonthly: 0,
  renewableElectricityMonthly: undefined,
  boilerCapacity: undefined,
  coalType: '',
  coalMonthly: undefined,
  biomassMonthly: undefined,
  lpgMonthly: undefined,
  dieselMonthly: undefined,
  otherFuelName: '',
  otherFuelMonthly: undefined,
  otherFuelUnit: '',
  electricityCostMonthly: 0,
  fuelCostMonthly: undefined,
  recycledRevenueMonthly: undefined,
  environmentalDamageCost: '',
};

const EMPTY_SELECT_VALUE = '__empty__';

export function Step1GeneralProduction({
  report,
}: {
  report: ReportStepContext;
}) {
  const form = useForm<Step1GeneralProductionValues>({
    defaultValues: fromStep1Section(
      DEFAULT_VALUES,
      report.section,
      report.businessDetail,
    ),
    mode: 'onBlur',
    resolver: zodResolver(step1GeneralProductionSchema),
  });
  const businessPark = report.businessDetail
    ? toIndustrialParkOption(report.businessDetail.zone.name)
    : null;
  const industrialParkOptions = businessPark
    ? INDUSTRIAL_PARK_OPTIONS.some(({ value }) => value === businessPark.value)
      ? INDUSTRIAL_PARK_OPTIONS
      : [...INDUSTRIAL_PARK_OPTIONS, businessPark]
    : INDUSTRIAL_PARK_OPTIONS;
  const step = useReportStep({
    report,
    stepKey: 'general-production',
    form,
    toPayload: toStep1Payload,
  });

  return (
    <ReportFormShell
      completedSteps={report.completedSteps}
      currentStep="general-production"
      description="Thông tin chung doanh nghiệp và tình hình sản xuất, sử dụng năng lượng."
      alert={
        <ReportInfoAlert>
          Vui lòng cung cấp dữ liệu định mức thực tế trung bình trong 12 tháng
          gần nhất. Các số liệu này là căn cứ tính toán hạn ngạch và cường độ
          phát thải theo tiêu chuẩn ISO 14064-1.
        </ReportInfoAlert>
      }
      devTools={
        <ReportDevAutofillBar
          disabled={step.isCompleting || step.isSavingDraft}
          getExistingStep1={() => form.getValues()}
          onFillCurrentStep={() =>
            step.resetForm(generateStep1Sample(form.getValues()))
          }
          onVersionChange={step.setVersion}
          reportId={report.reportId}
          stepKey="general-production"
          version={step.version}
        />
      }
      title="Báo Cáo Hiện Trạng Môi Trường & Xử Lý Chất Thải Doanh Nghiệp"
    >
      <FormProvider {...form}>
        <ReportStepForm key={step.formResetKey} onSubmit={step.complete}>
          <ReportSection title="1. Thông tin chung doanh nghiệp">
            <ReportTextField<Step1GeneralProductionValues>
              label="Tên Đơn vị / Doanh nghiệp (DN)"
              name="businessName"
              placeholder="VD: Công ty TNHH Sản xuất & Công nghệ Xanh Đà Nẵng"
              readOnly={Boolean(report.businessDetail)}
              required
            />
            <ReportTextField<Step1GeneralProductionValues>
              label="Mã số thuế / Mã số doanh nghiệp"
              name="taxCode"
              placeholder="Nhập 10 hoặc 13 chữ số"
              readOnly={Boolean(report.businessDetail)}
              required
            />
            <ReportFieldStack>
              <ReportFieldLabel htmlFor="report-industrialPark" required>
                Khu công nghiệp trực thuộc
              </ReportFieldLabel>
              <Controller
                control={form.control}
                name="industrialPark"
                render={({ field }) => (
                  <Select
                    disabled={Boolean(report.businessDetail)}
                    onValueChange={(value) =>
                      field.onChange(value === EMPTY_SELECT_VALUE ? '' : value)
                    }
                    value={field.value}
                  >
                    <SelectTrigger
                      className="w-full"
                      id="report-industrialPark"
                      onBlur={field.onBlur}
                      ref={field.ref}
                    >
                      <SelectValue placeholder="-- Vui lòng chọn KCN --" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={EMPTY_SELECT_VALUE}>
                        -- Vui lòng chọn KCN --
                      </SelectItem>
                      {industrialParkOptions.map(({ value, label }) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <ReportFieldError
                message={form.formState.errors.industrialPark?.message}
              />
            </ReportFieldStack>
            <ReportTextField<Step1GeneralProductionValues>
              label="Địa chỉ trụ sở / nhà xưởng trong KCN"
              name="address"
              placeholder="VD: Đường số 3, KCN Hòa Khánh, Phường Hòa Khánh Bắc, Quận Liên Chiểu"
              readOnly={Boolean(report.businessDetail)}
              required
            />
            <ReportTextField<Step1GeneralProductionValues>
              label="Họ và tên người cung cấp thông tin"
              name="contactName"
              placeholder="Nhập họ và tên người đại diện điền khảo sát"
              required
            />
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <ReportTextField<Step1GeneralProductionValues>
                  help="Bộ phận chuyên trách về môi trường, kỹ thuật hoặc ban giám đốc điều hành"
                  label="Chức danh / Phòng ban"
                  name="titleDepartment"
                  placeholder="VD: Trưởng phòng An toàn - Môi trường / Quản đốc xưởng"
                />
              </div>
              <ReportTextField<Step1GeneralProductionValues>
                label="Số điện thoại liên hệ / Hotline"
                name="phone"
                placeholder="09xx xxx xxx"
                required
                type="tel"
              />
            </div>
          </ReportSection>

          <ReportSection title="2. Lĩnh vực & Nhân lực">
            <ReportTextareaField<Step1GeneralProductionValues>
              help="Lĩnh vực đăng ký hoạt động mã ngành theo giấy phép đầu tư"
              label="Lĩnh vực sản xuất chính"
              name="productionField"
              placeholder="Nhập các lĩnh vực hoạt động sản xuất chính của doanh nghiệp"
              required
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <ReportNumberField<Step1GeneralProductionValues>
                help="Tổng quy mô nhân sự hiện tại của toàn bộ cơ sở/doanh nghiệp"
                label="Tổng số nhân viên"
                name="totalEmployees"
                required
                unit="người"
              />
              <ReportNumberField<Step1GeneralProductionValues>
                label="Công nhân chính thức"
                name="officialEmployees"
                required
                unit="người"
              />
              <ReportNumberField<Step1GeneralProductionValues>
                label="Công nhân thời vụ"
                name="seasonalEmployees"
                unit="người"
              />
              <ReportNumberField<Step1GeneralProductionValues>
                label="Lao động khác"
                name="otherEmployees"
                unit="người"
              />
            </div>
          </ReportSection>

          <ReportSection title="3. Nguyên vật liệu & Công suất thiết kế">
            <ReportTextareaField<Step1GeneralProductionValues>
              label="Vật liệu chính TB/tháng"
              name="materials"
              placeholder="Ví dụ: Thép cán nóng (350 tấn/tháng)"
              required
            />
            <ReportFieldStack>
              <ReportFieldLabel htmlFor="report-capacityQuantity" required>
                Công suất nhà máy
              </ReportFieldLabel>
              <div className="grid grid-cols-[3fr_2fr] gap-2">
                <Input
                  aria-invalid={Boolean(form.formState.errors.capacityQuantity)}
                  aria-label="Giá trị công suất nhà máy"
                  id="report-capacityQuantity"
                  min={0}
                  placeholder="Ví dụ: 25000"
                  step="0.01"
                  type="number"
                  {...form.register('capacityQuantity', {
                    setValueAs: (value: string) =>
                      value === '' ? undefined : Number(value),
                  })}
                />
                <Input
                  aria-invalid={Boolean(form.formState.errors.capacityUnit)}
                  aria-label="Đơn vị công suất nhà máy"
                  id="report-capacityUnit"
                  placeholder="Ví dụ: sản phẩm/tháng"
                  {...form.register('capacityUnit')}
                />
              </div>
              <ReportFieldError
                message={
                  form.formState.errors.capacityQuantity?.message ??
                  form.formState.errors.capacityUnit?.message
                }
              />
            </ReportFieldStack>
          </ReportSection>

          <ReportSection title="4. Nước & Điện năng sử dụng (TB/tháng)">
            <div className="grid gap-4 sm:grid-cols-2">
              <ReportNumberField<Step1GeneralProductionValues>
                label="Nước sạch"
                name="cleanWaterMonthly"
                required
                step="0.01"
                unit="m³/tháng"
              />
              <ReportTextField<Step1GeneralProductionValues>
                label="Nguồn nước"
                name="cleanWaterSource"
                placeholder="Nguồn nước (vd: Thủy cục KCN)"
                required
              />
              <ReportNumberField<Step1GeneralProductionValues>
                label="Điện lưới quốc gia (EVN)"
                name="gridElectricityMonthly"
                required
                step="0.01"
                unit="kWh/tháng"
              />
              <ReportNumberField<Step1GeneralProductionValues>
                label="Điện tái tạo tự dùng"
                name="renewableElectricityMonthly"
                step="0.01"
                unit="kWh/tháng"
              />
              <ReportNumberField<Step1GeneralProductionValues>
                label="Công suất lò hơi"
                name="boilerCapacity"
                step="0.01"
                unit="tấn/giờ"
              />
            </div>
          </ReportSection>

          <ReportSection title="5. Loại nhiên liệu sử dụng/tháng">
            <div className="grid gap-4 sm:grid-cols-2">
              <ReportFieldStack>
                <ReportFieldLabel htmlFor="report-coalType">
                  Than
                </ReportFieldLabel>
                <div className="grid grid-cols-[2fr_3fr] gap-2">
                  <Input
                    aria-label="Loại than"
                    id="report-coalType"
                    placeholder="Loại than"
                    {...form.register('coalType')}
                  />
                  <ReportUnitInput
                    aria-invalid={Boolean(form.formState.errors.coalMonthly)}
                    aria-label="Khối lượng than"
                    id="report-coalMonthly"
                    placeholder="0"
                    step="0.01"
                    type="number"
                    unit="tấn/tháng"
                    {...form.register('coalMonthly', {
                      setValueAs: (value: string) =>
                        value === '' ? undefined : Number(value),
                    })}
                  />
                </div>
                <ReportFieldError
                  message={form.formState.errors.coalMonthly?.message}
                />
              </ReportFieldStack>
              <ReportNumberField<Step1GeneralProductionValues>
                label="Sinh khối (Viên nén/Trấu)"
                name="biomassMonthly"
                step="0.01"
                unit="tấn/tháng"
              />
              <ReportNumberField<Step1GeneralProductionValues>
                label="Khí dầu mỏ hóa lỏng (LPG/Gas)"
                name="lpgMonthly"
                step="0.01"
                unit="kg/tháng"
              />
              <ReportNumberField<Step1GeneralProductionValues>
                label="Dầu máy phát / xe nâng (DO / FO)"
                name="dieselMonthly"
                step="0.01"
                unit="lít/tháng"
              />
              <div className="sm:col-span-2">
                <ReportFieldStack>
                  <ReportFieldLabel htmlFor="report-otherFuelName">
                    Nhiên liệu khác (nếu có)
                  </ReportFieldLabel>
                  <div className="grid gap-2 sm:grid-cols-[3fr_2fr_2fr]">
                    <Input
                      aria-label="Tên nhiên liệu khác"
                      id="report-otherFuelName"
                      placeholder="Tên nhiên liệu"
                      {...form.register('otherFuelName')}
                    />
                    <Input
                      aria-invalid={Boolean(
                        form.formState.errors.otherFuelMonthly,
                      )}
                      aria-label="Khối lượng nhiên liệu khác mỗi tháng"
                      id="report-otherFuelMonthly"
                      placeholder="Khối lượng"
                      step="0.01"
                      type="number"
                      {...form.register('otherFuelMonthly', {
                        setValueAs: (value: string) =>
                          value === '' ? undefined : Number(value),
                      })}
                    />
                    <ReportUnitInput
                      aria-label="Đơn vị nhiên liệu khác"
                      id="report-otherFuelUnit"
                      placeholder="Đơn vị"
                      unit="/tháng"
                      {...form.register('otherFuelUnit')}
                    />
                  </div>
                  <ReportFieldError
                    message={form.formState.errors.otherFuelMonthly?.message}
                  />
                </ReportFieldStack>
              </div>
            </div>
          </ReportSection>

          <ReportSection title="6. Chi phí năng lượng ước tính (VND/tháng)">
            <div className="grid gap-4 sm:grid-cols-3">
              <ReportNumberField<Step1GeneralProductionValues>
                label="Chi phí tiền điện"
                name="electricityCostMonthly"
                // required
                step="0.01"
                unit="VND/tháng"
              />
              <ReportNumberField<Step1GeneralProductionValues>
                label="Chi phí mua nhiên liệu đốt"
                name="fuelCostMonthly"
                step="0.01"
                unit="VND/tháng"
              />
              <ReportNumberField<Step1GeneralProductionValues>
                label="Doanh thu phụ phẩm / tái chế"
                name="recycledRevenueMonthly"
                step="0.01"
                unit="VND/tháng"
              />
            </div>
            <ReportTextField<Step1GeneralProductionValues>
              label="Thiệt hại môi trường (nếu có)"
              name="environmentalDamageCost"
              placeholder="Mô tả hoặc ước tính chi phí thiệt hại môi trường (nếu có)"
            />
          </ReportSection>

          <ReportActionBar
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
