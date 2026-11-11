'use client';

import { useState } from 'react';

import type { Route } from 'next';

import { zodResolver } from '@hookform/resolvers/zod';
import { FormProvider, useForm, useWatch } from 'react-hook-form';

import { useReportActions } from '../hooks/useReportActions';
import { REPORT_STEP_HREFS, isAllowedReportFile } from '../report-form-helpers';
import {
  type EnvironmentalReportValues,
  environmentalReportSchema,
} from '../schemas/report-step-environmental';
import {
  ReportActionBar,
  ReportFieldError,
  ReportFieldLabel,
  ReportFieldStack,
  ReportFilePicker,
  ReportInfoAlert,
  ReportRadioGroup,
  ReportSection,
} from './ReportFormPrimitives';
import { ReportFormShell } from './ReportFormShell';
import { ReportStepForm } from './ReportStepLayout';

const DEFAULT_VALUES: EnvironmentalReportValues = {
  environmentalDocument: 'da_co',
  environmentalPermit: 'da_cap',
  permitCode: '',
  iso14001: 'da_chung_nhan',
  cleanProduction: 'da_trien_khai',
  regularMonitoring: 'co',
  monitoringFrequency: '6m',
  automaticConnection: 'co',
};

export function ReportEnvironmentalStep() {
  const [file, setFile] = useState<File>();
  const [fileError, setFileError] = useState<string>();
  const { continueToNextStep, isPending, isSaving, saveDraft, saved } =
    useReportActions(REPORT_STEP_HREFS.water);
  const form = useForm<EnvironmentalReportValues>({
    defaultValues: DEFAULT_VALUES,
    mode: 'onBlur',
    resolver: zodResolver(environmentalReportSchema),
  });
  const environmentalDocument = useWatch({
    control: form.control,
    name: 'environmentalDocument',
  });
  const environmentalPermit = useWatch({
    control: form.control,
    name: 'environmentalPermit',
  });
  const iso14001 = useWatch({ control: form.control, name: 'iso14001' });
  const cleanProduction = useWatch({
    control: form.control,
    name: 'cleanProduction',
  });
  const regularMonitoring = useWatch({
    control: form.control,
    name: 'regularMonitoring',
  });
  const automaticConnection = useWatch({
    control: form.control,
    name: 'automaticConnection',
  });

  const selectFile = (nextFile: File | undefined) => {
    setFileError(undefined);
    if (!nextFile) return;
    if (!isAllowedReportFile(nextFile)) {
      setFile(undefined);
      setFileError('Định dạng tệp không được hỗ trợ hoặc vượt quá 25MB');
      return;
    }
    setFile(nextFile);
  };

  return (
    <ReportFormShell
      completedSteps={['general', 'materials']}
      currentStep="energy"
      description="Thu thập và phân tích dữ liệu hiện trạng môi trường phục vụ đề án chuyển đổi các Khu công nghiệp trên địa bàn TP. Đà Nẵng sang mô hình KCN Sinh thái bền vững."
      alert={
        <ReportInfoAlert>
          Vui lòng cung cấp chính xác tình trạng hồ sơ pháp lý, các chứng nhận
          quản lý môi trường và dữ liệu quan trắc phục vụ đánh giá mức độ đáp
          ứng tiêu chí sinh thái công nghiệp theo Nghị định 35/2022/NĐ-CP.
        </ReportInfoAlert>
      }
      footer={
        <div className="space-y-3 text-slate-600">
          <h2 className="text-base font-semibold tracking-wide text-slate-900">
            Hướng dẫn &amp; Giải thích tiêu chí
          </h2>
          <div>
            <h3 className="text-sm font-medium text-slate-800">
              Tiêu chuẩn KCN Sinh thái (Eco-Industrial Park)
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
              Theo quy chuẩn quốc tế và quy định hiện hành, doanh nghiệp cần áp
              dụng các giải pháp sản xuất sạch hơn và sử dụng tài nguyên hiệu
              quả.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-medium text-slate-800">
              Giám sát &amp; Truyền dẫn dữ liệu
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
              Kết nối dữ liệu tự động giúp trung tâm giám sát ứng phó sự cố kịp
              thời và cung cấp minh chứng cho việc thẩm định hồ sơ.
            </p>
          </div>
        </div>
      }
      title="Khảo sát KCN Sinh thái Đà Nẵng"
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
            Bước 3 / 9
          </span>
          <h2 className="text-sm font-semibold text-slate-800">
            3. Thực trạng Quản lý Môi trường
          </h2>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600">
          <div className="h-2 w-24 overflow-hidden rounded-full border border-slate-200 bg-slate-100 sm:w-32">
            <div className="h-full w-1/3 rounded-full bg-emerald-600" />
          </div>
          33%
        </div>
      </div>
      <FormProvider {...form}>
        <ReportStepForm
          className="space-y-7"
          onSubmit={form.handleSubmit(continueToNextStep)}
        >
          <ReportSection title="Hồ sơ pháp lý môi trường">
            <ReportRadioGroup
              label="Hồ sơ môi trường đã phê duyệt (ĐTM / Kế hoạch BVMT)"
              name="environmentalDocument"
              onChange={(value) =>
                form.setValue(
                  'environmentalDocument',
                  value as EnvironmentalReportValues['environmentalDocument'],
                )
              }
              options={[
                { label: 'Đã có', value: 'da_co' },
                { label: 'Chưa có', value: 'chua_co' },
              ]}
              required
              value={environmentalDocument}
            />
            <ReportRadioGroup
              help="Giấy phép môi trường tích hợp theo quy định của Luật Bảo vệ môi trường 2020."
              label="Giấy phép môi trường (GPMT) tích hợp"
              name="environmentalPermit"
              onChange={(value) =>
                form.setValue(
                  'environmentalPermit',
                  value as EnvironmentalReportValues['environmentalPermit'],
                )
              }
              options={[
                { label: 'Đã được cấp', value: 'da_cap' },
                { label: 'Chưa có', value: 'chua_co' },
              ]}
              required
              value={environmentalPermit}
            />
            <ReportFieldStack>
              <ReportFieldLabel htmlFor="report-permitCode">
                Số/mã giấy phép môi trường (nếu có)
              </ReportFieldLabel>
              <input
                className="h-10 w-full rounded-md border border-input bg-muted/40 px-3.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                id="report-permitCode"
                placeholder="Nhập số/mã giấy phép môi trường (nếu có)"
                {...form.register('permitCode')}
              />
            </ReportFieldStack>
            <div className="space-y-2">
              <ReportFieldLabel>
                Đính kèm tệp hồ sơ pháp lý (Quyết định phê duyệt / GPMT)
              </ReportFieldLabel>
              <ReportFilePicker
                file={file}
                onFileChange={selectFile}
                onRemove={() => setFile(undefined)}
              />
              <ReportFieldError message={fileError} />
            </div>
          </ReportSection>

          <ReportSection title="Chứng nhận & Sản xuất sạch hơn">
            <ReportRadioGroup
              label="Hệ thống quản lý môi trường ISO 14001"
              name="iso14001"
              onChange={(value) =>
                form.setValue(
                  'iso14001',
                  value as EnvironmentalReportValues['iso14001'],
                )
              }
              options={[
                { label: 'Đã chứng nhận', value: 'da_chung_nhan' },
                { label: 'Chưa áp dụng', value: 'chua_ap_dung' },
              ]}
              required
              value={iso14001}
            />
            <ReportRadioGroup
              help="Áp dụng các giải pháp giảm thiểu nguyên nhiên liệu, sử dụng năng lượng tiết kiệm và hiệu quả."
              label="Sản xuất sạch hơn (CP/RECP) & Kiểm toán năng lượng"
              name="cleanProduction"
              onChange={(value) =>
                form.setValue(
                  'cleanProduction',
                  value as EnvironmentalReportValues['cleanProduction'],
                )
              }
              options={[
                { label: 'Đã triển khai', value: 'da_trien_khai' },
                { label: 'Chưa tham gia', value: 'chua_tham_gia' },
              ]}
              required
              value={cleanProduction}
            />
          </ReportSection>

          <ReportSection title="Quan trắc & Kết nối dữ liệu">
            <ReportRadioGroup
              label="Quan trắc môi trường định kỳ"
              name="regularMonitoring"
              onChange={(value) =>
                form.setValue(
                  'regularMonitoring',
                  value as EnvironmentalReportValues['regularMonitoring'],
                )
              }
              options={[
                { label: 'Có thực hiện', value: 'co' },
                { label: 'Chưa làm', value: 'chua' },
              ]}
              required
              value={regularMonitoring}
            />
            <ReportFieldStack>
              <ReportFieldLabel htmlFor="report-monitoringFrequency">
                Tần suất quan trắc định kỳ
              </ReportFieldLabel>
              <select
                className="h-10 w-full rounded-md border border-input bg-background px-3.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                id="report-monitoringFrequency"
                {...form.register('monitoringFrequency')}
              >
                <option value="3m">
                  3 tháng / lần (Quy chuẩn thông thường)
                </option>
                <option value="6m">6 tháng / lần</option>
                <option value="12m">1 năm / lần</option>
                <option value="other">Tần suất đặc thù khác</option>
              </select>
            </ReportFieldStack>
            <ReportRadioGroup
              label="Kết quả quan trắc có kết nối dữ liệu tự động với KCN không?"
              name="automaticConnection"
              onChange={(value) =>
                form.setValue(
                  'automaticConnection',
                  value as EnvironmentalReportValues['automaticConnection'],
                )
              }
              options={[
                { label: 'Có kết nối (Online / SCADA)', value: 'co' },
                { label: 'Chưa kết nối', value: 'chua' },
              ]}
              required
              value={automaticConnection}
            />
          </ReportSection>

          {saved ? (
            <p className="text-sm text-emerald-700" role="status">
              Đã lưu bước 3 trên giao diện
            </p>
          ) : null}
          <ReportActionBar
            backHref={REPORT_STEP_HREFS.materials as Route}
            continueLabel="Lưu & Tiếp tục"
            isSaving={isSaving}
            isPending={isPending}
            onSave={saveDraft}
          />
        </ReportStepForm>
      </FormProvider>
    </ReportFormShell>
  );
}
