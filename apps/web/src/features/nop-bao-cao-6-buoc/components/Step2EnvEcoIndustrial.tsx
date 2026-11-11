'use client';

import { useState } from 'react';

import type { Route } from 'next';

import { zodResolver } from '@hookform/resolvers/zod';
import { FormProvider, useForm, useWatch } from 'react-hook-form';

import {
  ReportActionBar,
  ReportCheckboxGroup,
  ReportFieldError,
  ReportFieldLabel,
  ReportFieldStack,
  ReportFilePicker,
  ReportInfoAlert,
  ReportRadioGroup,
  ReportSection,
} from '@/features/business-portal/components/ReportFormPrimitives';
import { ReportStepForm } from '@/features/business-portal/components/ReportStepLayout';
import { isAllowedReportFile } from '@/features/business-portal/report-form-helpers';

import { useReportActions } from '../hooks/useReportActions';
import { REPORT_STEP_HREFS } from '../report-form-helpers';
import {
  type Step2EnvEcoIndustrialValues,
  step2EnvEcoIndustrialSchema,
} from '../schemas/step2-env-eco-industrial';
import { ReportFormShell } from './ReportFormShell';

const DEFAULT_VALUES: Step2EnvEcoIndustrialValues = {
  environmentalDocument: 'da_co',
  environmentalPermit: 'da_cap',
  permitCode: '',
  iso14001: 'da_chung_nhan',
  cleanProduction: 'da_trien_khai',
  regularMonitoring: 'co',
  monitoringFrequency: '6m',
  automaticConnection: 'co',
  eipKnowledge: 'well_known',
  leadershipInterest: 'high',
  readinessJoin: 'yes',
  readinessReason: '',
  supportNeeds: ['finance', 'technology', 'policy'],
};

export function Step2EnvEcoIndustrial() {
  const [file, setFile] = useState<File>();
  const [fileError, setFileError] = useState<string>();
  const { continueToNextStep, isPending, isSaving, saveDraft, saved } =
    useReportActions(REPORT_STEP_HREFS['wastewater-reuse']);
  const form = useForm<Step2EnvEcoIndustrialValues>({
    defaultValues: DEFAULT_VALUES,
    mode: 'onBlur',
    resolver: zodResolver(step2EnvEcoIndustrialSchema),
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
  const eipKnowledge = useWatch({
    control: form.control,
    name: 'eipKnowledge',
  });
  const leadershipInterest = useWatch({
    control: form.control,
    name: 'leadershipInterest',
  });
  const readinessJoin = useWatch({
    control: form.control,
    name: 'readinessJoin',
  });
  const supportNeeds =
    useWatch({ control: form.control, name: 'supportNeeds' }) ?? [];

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
      completedSteps={['general-production']}
      currentStep="environment-eco-industrial"
      description="Thực trạng quản lý môi trường và mức độ sẵn sàng tham gia mô hình KCN sinh thái của doanh nghiệp."
      alert={
        <ReportInfoAlert>
          Vui lòng cung cấp chính xác tình trạng hồ sơ pháp lý, các chứng nhận
          quản lý môi trường và dữ liệu quan trắc phục vụ đánh giá mức độ đáp
          ứng tiêu chí sinh thái công nghiệp theo Nghị định 35/2022/NĐ-CP.
        </ReportInfoAlert>
      }
      title="Khảo sát KCN Sinh thái Đà Nẵng"
    >
      <FormProvider {...form}>
        <ReportStepForm
          className="space-y-7"
          onSubmit={form.handleSubmit(continueToNextStep)}
        >
          <ReportSection title="1. Hồ sơ pháp lý môi trường">
            <ReportRadioGroup
              label="Hồ sơ môi trường đã phê duyệt (ĐTM / Kế hoạch BVMT)"
              name="environmentalDocument"
              onChange={(value) =>
                form.setValue(
                  'environmentalDocument',
                  value as Step2EnvEcoIndustrialValues['environmentalDocument'],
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
                  value as Step2EnvEcoIndustrialValues['environmentalPermit'],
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

          <ReportSection title="2. Chứng nhận & Sản xuất sạch hơn">
            <ReportRadioGroup
              label="Hệ thống quản lý môi trường ISO 14001"
              name="iso14001"
              onChange={(value) =>
                form.setValue(
                  'iso14001',
                  value as Step2EnvEcoIndustrialValues['iso14001'],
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
                  value as Step2EnvEcoIndustrialValues['cleanProduction'],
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

          <ReportSection title="3. Quan trắc & Kết nối dữ liệu">
            <ReportRadioGroup
              label="Quan trắc môi trường định kỳ"
              name="regularMonitoring"
              onChange={(value) =>
                form.setValue(
                  'regularMonitoring',
                  value as Step2EnvEcoIndustrialValues['regularMonitoring'],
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
                  value as Step2EnvEcoIndustrialValues['automaticConnection'],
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

          <ReportSection title="4. Nhận thức & Mức độ quan tâm">
            <ReportRadioGroup
              help="Định nghĩa theo Điều 32 Nghị định 35/2022/NĐ-CP."
              label="Doanh nghiệp đã biết hoặc tiếp cận thông tin về mô hình KCN sinh thái chưa?"
              name="eipKnowledge"
              onChange={(value) =>
                form.setValue(
                  'eipKnowledge',
                  value as Step2EnvEcoIndustrialValues['eipKnowledge'],
                )
              }
              options={[
                { label: 'Đã biết rõ', value: 'well_known' },
                { label: 'Chưa từng tiếp cận', value: 'unknown' },
              ]}
              required
              value={eipKnowledge}
            />
            <ReportRadioGroup
              help="Đánh giá mức độ sẵn sàng phân bổ ngân sách và nhân lực."
              label="Mức độ quan tâm của Ban lãnh đạo DN về việc chuyển đổi xanh"
              name="leadershipInterest"
              onChange={(value) =>
                form.setValue(
                  'leadershipInterest',
                  value as Step2EnvEcoIndustrialValues['leadershipInterest'],
                )
              }
              options={[
                { label: 'Cao', value: 'high' },
                { label: 'Trung bình', value: 'medium' },
                { label: 'Thấp', value: 'low' },
              ]}
              required
              value={leadershipInterest}
            />
          </ReportSection>

          <ReportSection title="5. Sẵn sàng tham gia">
            <ReportRadioGroup
              label="DN có sẵn sàng tham gia quản lý và chuyển đổi theo mô hình KCN sinh thái không?"
              name="readinessJoin"
              onChange={(value) =>
                form.setValue(
                  'readinessJoin',
                  value as Step2EnvEcoIndustrialValues['readinessJoin'],
                )
              }
              options={[
                { label: 'Không', value: 'no' },
                { label: 'Có - Sẵn sàng tham gia', value: 'yes' },
              ]}
              required
              value={readinessJoin}
            />
            {readinessJoin === 'no' ? (
              <ReportFieldStack>
                <ReportFieldLabel htmlFor="report-readinessReason">
                  Lý do chưa thể tham gia
                </ReportFieldLabel>
                <input
                  className="h-10 w-full rounded-md border border-input bg-background px-3.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  id="report-readinessReason"
                  placeholder="Nhập lý do chưa thể tham gia (VD: thiếu vốn, vướng mắc pháp lý...)"
                  {...form.register('readinessReason')}
                />
              </ReportFieldStack>
            ) : null}
            <ReportCheckboxGroup
              label="Nếu CÓ: DN cần cơ quan chức năng hỗ trợ những hạng mục nào?"
              onChange={(nextValue) =>
                form.setValue(
                  'supportNeeds',
                  nextValue as Step2EnvEcoIndustrialValues['supportNeeds'],
                )
              }
              options={[
                {
                  label: 'Hỗ trợ Tài chính & Vốn vay ưu đãi',
                  value: 'finance',
                },
                {
                  label: 'Hỗ trợ Công nghệ & Kỹ thuật RECP',
                  value: 'technology',
                },
                { label: 'Cơ chế & Pháp lý thử nghiệm', value: 'policy' },
                {
                  label: 'Đào tạo nhân lực & Kiểm kê phát thải',
                  value: 'training',
                },
              ]}
              value={supportNeeds}
            />
            <ReportFieldError
              message={form.formState.errors.supportNeeds?.message}
            />
          </ReportSection>

          {saved ? (
            <p className="text-sm text-emerald-700" role="status">
              Đã lưu bản nháp trên giao diện
            </p>
          ) : null}
          <ReportActionBar
            backHref={REPORT_STEP_HREFS['general-production'] as Route}
            continueLabel="Tiếp tục"
            isPending={isPending}
            isSaving={isSaving}
            onSave={saveDraft}
          />
        </ReportStepForm>
      </FormProvider>
    </ReportFormShell>
  );
}
