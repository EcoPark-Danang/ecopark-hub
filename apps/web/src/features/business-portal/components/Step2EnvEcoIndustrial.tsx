'use client';

import { useRef } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, FormProvider, useForm, useWatch } from 'react-hook-form';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import { ReportDevAutofillBar } from '../dev/ReportDevAutofillBar';
import { generateStep2Sample } from '../dev/report-sample-generator';
import { useReportStep } from '../hooks/useReportStep';
import { reportStepHref } from '../report-form-helpers';
import {
  MONITORING_CUSTOM_MONTHS_MAX,
  type Step2EnvEcoIndustrialValues,
  fromStep2Section,
  step2EnvEcoIndustrialSchema,
  toStep2Payload,
} from '../schemas/step2-env-eco-industrial';
import type { ReportStepContext } from '../types/report-form';
import {
  ReportActionBar,
  ReportCheckboxGroup,
  ReportFieldError,
  ReportFieldLabel,
  ReportFieldStack,
  ReportInfoAlert,
  ReportRadioGroup,
  ReportSection,
  ReportUnitInput,
} from './ReportFormPrimitives';
import { ReportFormShell } from './ReportFormShell';
import { ReportStepForm } from './ReportStepLayout';
import { ReportTextField } from './ReportTextField';

const DEFAULT_VALUES: Step2EnvEcoIndustrialValues = {
  environmentalDocument: 'da_co',
  environmentalPermit: 'da_cap',
  iso14001: 'da_chung_nhan',
  cleanProduction: 'da_trien_khai',
  regularMonitoring: 'co',
  monitoringFrequency: '3m',
  monitoringCustomMonths: undefined,
  monitoringParameters: '',
  automaticConnection: 'co',
  eipKnowledge: 'well_known',
  leadershipInterest: 'high',
  readinessJoin: 'yes',
  readinessReason: '',
  supportNeeds: ['finance', 'technology', 'policy'],
};

export function Step2EnvEcoIndustrial({
  report,
}: {
  report: ReportStepContext;
}) {
  const form = useForm<Step2EnvEcoIndustrialValues>({
    defaultValues: fromStep2Section(DEFAULT_VALUES, report.section),
    mode: 'onBlur',
    resolver: zodResolver(step2EnvEcoIndustrialSchema),
  });
  const step = useReportStep({
    report,
    stepKey: 'environment-eco-industrial',
    form,
    toPayload: toStep2Payload,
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
  const monitoringFrequency = useWatch({
    control: form.control,
    name: 'monitoringFrequency',
  });
  // Set when the user picks "other" so focus moves to the months input once
  // the select closes, instead of returning to the select trigger.
  const shouldFocusCustomMonths = useRef(false);
  const monitoringCustomMonthsError =
    form.formState.errors.monitoringCustomMonths?.message;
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

  return (
    <ReportFormShell
      completedSteps={report.completedSteps}
      currentStep="environment-eco-industrial"
      description="Hiện trạng quản lý môi trường và mức độ sẵn sàng chuyển đổi mô hình KCN sinh thái."
      alert={
        <ReportInfoAlert>
          Vui lòng cung cấp chính xác tình trạng hồ sơ pháp lý, các chứng nhận
          quản lý môi trường và dữ liệu quan trắc phục vụ đánh giá mức độ đáp
          ứng tiêu chí sinh thái công nghiệp theo Nghị định 35/2022/NĐ-CP.
        </ReportInfoAlert>
      }
      devTools={
        <ReportDevAutofillBar
          disabled={step.isCompleting || step.isSavingDraft}
          onFillCurrentStep={() => step.resetForm(generateStep2Sample())}
          onVersionChange={step.setVersion}
          reportId={report.reportId}
          stepKey="environment-eco-industrial"
          version={step.version}
        />
      }
      title="Báo Cáo Hiện Trạng Môi Trường & Xử Lý Chất Thải Doanh Nghiệp"
    >
      <FormProvider {...form}>
        <ReportStepForm
          className="space-y-7"
          key={step.formResetKey}
          onSubmit={step.complete}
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
            {regularMonitoring === 'co' ? (
              <div className="space-y-4 pl-6">
                <ReportFieldStack>
                  <ReportFieldLabel htmlFor="report-monitoringFrequency">
                    Tần suất quan trắc định kỳ
                  </ReportFieldLabel>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                    <Controller
                      control={form.control}
                      name="monitoringFrequency"
                      render={({ field }) => (
                        <Select
                          onValueChange={(value) => {
                            field.onChange(value);
                            shouldFocusCustomMonths.current = value === 'other';
                            if (value !== 'other') {
                              form.setValue(
                                'monitoringCustomMonths',
                                undefined,
                              );
                              form.clearErrors('monitoringCustomMonths');
                            }
                          }}
                          value={field.value}
                        >
                          <SelectTrigger
                            className="w-full sm:flex-1"
                            id="report-monitoringFrequency"
                            onBlur={field.onBlur}
                            ref={field.ref}
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent
                            onCloseAutoFocus={(event) => {
                              if (!shouldFocusCustomMonths.current) return;
                              shouldFocusCustomMonths.current = false;
                              event.preventDefault();
                              form.setFocus('monitoringCustomMonths');
                            }}
                          >
                            <SelectItem value="3m">3 tháng / lần</SelectItem>
                            <SelectItem value="4m">4 tháng / lần</SelectItem>
                            <SelectItem value="6m">6 tháng / lần</SelectItem>
                            <SelectItem value="12m">1 năm / lần</SelectItem>
                            <SelectItem value="other">
                              Tần suất đặc thù khác
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    />
                    {monitoringFrequency === 'other' ? (
                      <div className="space-y-1 sm:w-48">
                        <ReportUnitInput
                          aria-invalid={Boolean(monitoringCustomMonthsError)}
                          aria-label="Số tháng / lần"
                          id="report-monitoringCustomMonths"
                          min={1}
                          max={MONITORING_CUSTOM_MONTHS_MAX}
                          placeholder="Nhập số tháng"
                          step={1}
                          type="number"
                          unit="tháng / lần"
                          {...form.register('monitoringCustomMonths', {
                            setValueAs: (value: string) =>
                              value === '' ? undefined : Number(value),
                          })}
                        />
                        <ReportFieldError
                          message={monitoringCustomMonthsError}
                        />
                      </div>
                    ) : null}
                  </div>
                </ReportFieldStack>
                <ReportTextField<Step2EnvEcoIndustrialValues>
                  label="Các thông số quan trắc"
                  name="monitoringParameters"
                  placeholder="VD: pH, COD, BOD₅, TSS, Amoni, bụi, SO₂, NOx..."
                />
              </div>
            ) : null}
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

          <ReportSection title="4. Nhận thức, Mức độ quan tâm & Sẵn sàng tham gia">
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
              <ReportFieldStack className="pl-6">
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
            {readinessJoin === 'yes' ? (
              <div className="pl-6">
                <ReportCheckboxGroup
                  label="Nếu CÓ: DN cần cơ quan chức năng hỗ trợ những hạng mục nào? (Không bắt buộc)"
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
                  ]}
                  value={supportNeeds}
                />
              </div>
            ) : null}
          </ReportSection>

          <ReportActionBar
            backHref={reportStepHref('general-production', report.reportId)}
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
