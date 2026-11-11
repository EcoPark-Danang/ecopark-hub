'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { FormProvider, useForm } from 'react-hook-form';

import { useReportActions } from '../hooks/useReportActions';
import { REPORT_STEP_HREFS } from '../report-form-helpers';
import {
  type GeneralReportValues,
  generalReportSchema,
} from '../schemas/report-step-general';
import {
  ReportActionBar,
  ReportFieldError,
  ReportFieldLabel,
  ReportFieldStack,
} from './ReportFormPrimitives';
import { ReportFormShell } from './ReportFormShell';
import { ReportStepForm } from './ReportStepLayout';
import { ReportTextField } from './ReportTextField';

const DEFAULT_VALUES: GeneralReportValues = {
  businessName: '',
  taxCode: '',
  industrialPark: '',
  address: '',
  contactName: '',
  titleDepartment: '',
  phone: '',
  email: '',
};

export function ReportGeneralStep() {
  const { continueToNextStep, isPending, isSaving, saveDraft, saved } =
    useReportActions(REPORT_STEP_HREFS.materials);
  const form = useForm<GeneralReportValues>({
    defaultValues: DEFAULT_VALUES,
    mode: 'onBlur',
    resolver: zodResolver(generalReportSchema),
  });

  return (
    <ReportFormShell
      completedSteps={[]}
      currentStep="general"
      description="Thu thập cơ sở dữ liệu hiện trạng phục vụ chuyển đổi mô hình KCN sinh thái tại TP Đà Nẵng."
      footer={
        <div className="mx-auto max-w-xl space-y-4 text-xs text-slate-500">
          <h2 className="text-sm font-semibold text-slate-900">Hướng dẫn</h2>
          <div>
            <h3 className="font-semibold text-slate-800">
              Mục đích thu thập thông tin chung
            </h3>
            <p className="mt-1 leading-relaxed">
              Dữ liệu cung cấp là cơ sở xác thực pháp lý và hồ sơ định danh
              doanh nghiệp trong chương trình đánh giá tiềm năng liên kết cộng
              sinh công nghiệp (EIP) tại Đà Nẵng.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-slate-800">
              Bảo mật thông tin &amp; Hỗ trợ kỹ thuật
            </h3>
            <p className="mt-1 leading-relaxed">
              Tất cả dữ liệu kê khai được lưu trữ bảo mật theo quy định quản lý
              cơ sở dữ liệu KCN. Trong trường hợp cần hỗ trợ, vui lòng liên hệ
              Ban Quản lý Khu công nghệ cao và các khu công nghiệp Đà Nẵng
              (DHPIZA).
            </p>
          </div>
        </div>
      }
      title="Khảo sát KCN Sinh thái Đà Nẵng"
    >
      <FormProvider {...form}>
        <ReportStepForm
          className="max-w-xl"
          onSubmit={form.handleSubmit(continueToNextStep)}
        >
          <ReportTextField<GeneralReportValues>
            label="Tên Đơn vị / Doanh nghiệp (DN)"
            name="businessName"
            placeholder="VD: Công ty TNHH Sản xuất & Công nghệ Xanh Đà Nẵng"
            required
          />
          <ReportTextField<GeneralReportValues>
            label="Mã số thuế / Mã số doanh nghiệp"
            name="taxCode"
            placeholder="Nhập 10 hoặc 13 chữ số"
            required
          />
          <ReportFieldStack>
            <ReportFieldLabel htmlFor="report-industrial-park" required>
              Khu công nghiệp trực thuộc
            </ReportFieldLabel>
            <select
              className="h-10 w-full rounded-md border border-input bg-background px-3.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              id="report-industrial-park"
              {...form.register('industrialPark')}
            >
              <option value="">-- Vui lòng chọn KCN --</option>
              <option value="hoa-khanh">Khu Công nghiệp Hòa Khánh</option>
              <option value="hoa-khanh-mr">
                Khu Công nghiệp Hòa Khánh Mở rộng
              </option>
              <option value="lien-chieu">Khu Công nghiệp Liên Chiểu</option>
              <option value="hoa-cam">Khu Công nghiệp Hòa Cầm</option>
              <option value="da-nang">Khu Công nghiệp Đà Nẵng (An Đồn)</option>
              <option value="dich-vu-thuy-san">
                KCN Dịch vụ Thủy sản Đà Nẵng
              </option>
            </select>
            <ReportFieldError
              message={form.formState.errors.industrialPark?.message}
            />
          </ReportFieldStack>
          <ReportTextField<GeneralReportValues>
            label="Địa chỉ trụ sở / nhà xưởng trong KCN"
            name="address"
            placeholder="VD: Đường số 3, KCN Hòa Khánh, Phường Hòa Khánh Bắc, Quận Liên Chiểu"
            required
          />
          <ReportTextField<GeneralReportValues>
            label="Họ và tên người cung cấp thông tin"
            name="contactName"
            placeholder="Nhập họ và tên người đại diện điền khảo sát"
            required
          />
          <ReportTextField<GeneralReportValues>
            help="Bộ phận chuyên trách về môi trường, kỹ thuật hoặc ban giám đốc điều hành"
            label="Chức danh / Phòng ban"
            name="titleDepartment"
            placeholder="VD: Trưởng phòng An toàn - Môi trường / Quản đốc xưởng"
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <ReportTextField<GeneralReportValues>
              label="Số điện thoại liên hệ / Hotline"
              name="phone"
              placeholder="09xx xxx xxx"
              required
              type="tel"
            />
            <ReportTextField<GeneralReportValues>
              label="Email công vụ"
              name="email"
              placeholder="name@company.com.vn"
              required
              type="email"
            />
          </div>
          {saved ? (
            <p className="text-sm text-emerald-700" role="status">
              Đã lưu bản nháp trên giao diện
            </p>
          ) : null}
          <ReportActionBar
            isPending={isPending}
            isSaving={isSaving}
            onSave={saveDraft}
          />
        </ReportStepForm>
      </FormProvider>
    </ReportFormShell>
  );
}
