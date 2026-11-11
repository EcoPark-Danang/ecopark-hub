'use client';

import type { Route } from 'next';

import { zodResolver } from '@hookform/resolvers/zod';
import { FormProvider, useForm } from 'react-hook-form';

import { useReportActions } from '../hooks/useReportActions';
import { REPORT_STEP_HREFS } from '../report-form-helpers';
import {
  type ProductionEnergyReportValues,
  productionEnergyReportSchema,
} from '../schemas/report-step-production-energy';
import {
  ReportActionBar,
  ReportFieldLabel,
  ReportFieldStack,
  ReportInfoAlert,
  ReportSection,
} from './ReportFormPrimitives';
import { ReportFormShell } from './ReportFormShell';
import { ReportNumberField } from './ReportNumberField';
import { ReportStepForm } from './ReportStepLayout';
import { ReportTextField } from './ReportTextField';
import { ReportTextareaField } from './ReportTextareaField';

const DEFAULT_VALUES: ProductionEnergyReportValues = {
  productionField: '',
  totalEmployees: 0,
  officialEmployees: 0,
  seasonalEmployees: undefined,
  otherEmployees: undefined,
  materials: '',
  capacity: '',
  cleanWaterSource: '',
  cleanWaterMonthly: 0,
  gridElectricityMonthly: 0,
  renewableElectricityMonthly: undefined,
  boilerCapacity: undefined,
  coalMonthly: undefined,
  biomassMonthly: undefined,
  lpgMonthly: undefined,
  dieselMonthly: undefined,
  otherFuelName: '',
  otherFuelMonthly: undefined,
  electricityCostMonthly: 0,
  fuelCostMonthly: undefined,
  recycledRevenueMonthly: undefined,
};

export function ReportProductionEnergyStep() {
  const { continueToNextStep, isPending, isSaving, saveDraft, saved } =
    useReportActions(REPORT_STEP_HREFS.energy);
  const form = useForm<ProductionEnergyReportValues>({
    defaultValues: DEFAULT_VALUES,
    mode: 'onBlur',
    resolver: zodResolver(productionEnergyReportSchema),
  });

  return (
    <ReportFormShell
      completedSteps={['general']}
      currentStep="materials"
      description="Hoàn thành bảng khai báo thông tin kỹ thuật phục vụ thẩm tra và tính toán định mức phát thải."
      alert={
        <ReportInfoAlert>
          Vui lòng cung cấp dữ liệu định mức thực tế trung bình trong 12 tháng
          gần nhất. Các số liệu này là căn cứ tính toán hạn ngạch và cường độ
          phát thải theo tiêu chuẩn ISO 14064-1.
        </ReportInfoAlert>
      }
      footer={
        <div className="space-y-2 text-xs leading-relaxed text-slate-500">
          <h2 className="text-sm font-semibold text-slate-900">
            Hướng dẫn &amp; Lưu ý thẩm tra:
          </h2>
          <p>
            • <strong>Đơn vị đo lường:</strong> Vui lòng giữ nguyên chuẩn đơn vị
            tính theo bảng kê. Trường hợp sử dụng đơn vị khác, vui lòng chuyển
            đổi về kWh hoặc kg tương đương.
          </p>
          <p>
            • <strong>Bằng chứng kiểm chứng:</strong> Đính kèm hóa đơn tiền điện
            và bảng kê nhập nhiên liệu sẽ được thực hiện tại bước hồ sơ chứng
            minh.
          </p>
        </div>
      }
      title="Báo cáo kiểm kê & Phát thải KNK"
    >
      <FormProvider {...form}>
        <ReportStepForm onSubmit={form.handleSubmit(continueToNextStep)}>
          <ReportSection title="1. Lĩnh vực & Nhân lực">
            <ReportTextareaField<ProductionEnergyReportValues>
              help="Lĩnh vực đăng ký hoạt động mã ngành theo giấy phép đầu tư"
              label="Lĩnh vực sản xuất chính"
              name="productionField"
              placeholder="Nhập các lĩnh vực hoạt động sản xuất chính của doanh nghiệp"
              required
            />
            <ReportNumberField<ProductionEnergyReportValues>
              help="Tổng quy mô nhân sự hiện tại của toàn bộ cơ sở/doanh nghiệp"
              label="Tổng số lao động/nhân viên"
              name="totalEmployees"
              required
              unit="người"
            />
            <ReportNumberField<ProductionEnergyReportValues>
              label="Công nhân chính thức"
              name="officialEmployees"
              required
              unit="người"
            />
            <ReportNumberField<ProductionEnergyReportValues>
              label="Công nhân thời vụ"
              name="seasonalEmployees"
              unit="người"
            />
            <ReportNumberField<ProductionEnergyReportValues>
              label="Lao động khác"
              name="otherEmployees"
              unit="người"
            />
          </ReportSection>

          <ReportSection title="2. Nguyên vật liệu & Công suất thiết kế">
            <ReportTextareaField<ProductionEnergyReportValues>
              label="Vật liệu chính TB/tháng"
              name="materials"
              placeholder="Ví dụ: Thép cán nóng (350 tấn/tháng)"
              required
            />
            <ReportTextField<ProductionEnergyReportValues>
              label="Công suất nhà máy"
              name="capacity"
              placeholder="Ví dụ: 25.000 sản phẩm/ngày"
              required
            />
          </ReportSection>

          <ReportSection title="3. Nước & Điện năng sử dụng (TB/tháng)">
            <ReportTextField<ProductionEnergyReportValues>
              label="Nguồn nước"
              name="cleanWaterSource"
              placeholder="Nguồn nước (vd: Thủy cục KCN)"
              required
            />
            <ReportNumberField<ProductionEnergyReportValues>
              label="Nước sạch sử dụng"
              name="cleanWaterMonthly"
              required
              unit="m³/tháng"
            />
            <ReportNumberField<ProductionEnergyReportValues>
              label="Điện lưới quốc gia (EVN)"
              name="gridElectricityMonthly"
              required
              unit="kWh/tháng"
            />
            <ReportNumberField<ProductionEnergyReportValues>
              label="Điện tái tạo tự dùng"
              name="renewableElectricityMonthly"
              unit="kWh/tháng"
            />
            <ReportNumberField<ProductionEnergyReportValues>
              label="Công suất lò hơi"
              name="boilerCapacity"
              unit="tấn/giờ"
            />
          </ReportSection>

          <ReportSection title="4. Nhiên liệu đốt trực tiếp (TB/tháng)">
            <ReportNumberField<ProductionEnergyReportValues>
              label="Than đá"
              name="coalMonthly"
              unit="tấn/tháng"
            />
            <ReportNumberField<ProductionEnergyReportValues>
              label="Sinh khối (Viên nén/Trấu)"
              name="biomassMonthly"
              unit="tấn/tháng"
            />
            <ReportNumberField<ProductionEnergyReportValues>
              label="Khí dầu mỏ hóa lỏng (LPG/Gas)"
              name="lpgMonthly"
              unit="kg/tháng"
            />
            <ReportNumberField<ProductionEnergyReportValues>
              label="Dầu máy phát / xe nâng (DO / FO)"
              name="dieselMonthly"
              unit="lít/tháng"
            />
            <div className="grid gap-2 sm:grid-cols-3">
              <ReportFieldStack>
                <ReportFieldLabel htmlFor="report-otherFuelName">
                  Nhiên liệu khác (nếu có)
                </ReportFieldLabel>
                <input
                  className="h-10 w-full rounded-md border border-input bg-background px-3.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  id="report-otherFuelName"
                  placeholder="Tên nhiên liệu"
                  {...form.register('otherFuelName')}
                />
              </ReportFieldStack>
              <div className="sm:col-span-2">
                <ReportNumberField<ProductionEnergyReportValues>
                  label="Số lượng tiêu thụ"
                  name="otherFuelMonthly"
                  unit="đơn vị/tháng"
                />
              </div>
            </div>
          </ReportSection>

          <ReportSection title="5. Chi phí năng lượng ước tính (VND/tháng)">
            <ReportNumberField<ProductionEnergyReportValues>
              label="Chi phí tiền điện"
              name="electricityCostMonthly"
              required
              unit="VND/tháng"
            />
            <ReportNumberField<ProductionEnergyReportValues>
              label="Chi phí mua nhiên liệu đốt"
              name="fuelCostMonthly"
              unit="VND/tháng"
            />
            <ReportNumberField<ProductionEnergyReportValues>
              label="Doanh thu phụ phẩm / tái chế"
              name="recycledRevenueMonthly"
              unit="VND/tháng"
            />
          </ReportSection>

          {saved ? (
            <p className="text-sm text-emerald-700" role="status">
              Đã lưu bước 2 trên giao diện
            </p>
          ) : null}
          <ReportActionBar
            backHref={REPORT_STEP_HREFS.general as Route}
            continueLabel="Tiếp tục"
            isSaving={isSaving}
            isPending={isPending}
            onSave={saveDraft}
          />
        </ReportStepForm>
      </FormProvider>
    </ReportFormShell>
  );
}
