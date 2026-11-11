'use client';

import type { Route } from 'next';

import { zodResolver } from '@hookform/resolvers/zod';
import { FormProvider, useForm, useWatch } from 'react-hook-form';

import { useReportActions } from '../hooks/useReportActions';
import { REPORT_STEP_HREFS } from '../report-form-helpers';
import {
  type EcoIndustrialReportValues,
  ecoIndustrialReportSchema,
} from '../schemas/report-step-eco-industrial';
import {
  ReportActionBar,
  ReportCheckboxGroup,
  ReportFieldError,
  ReportFieldLabel,
  ReportFieldStack,
  ReportRadioGroup,
  ReportSection,
} from './ReportFormPrimitives';
import { ReportFormShell } from './ReportFormShell';
import { ReportStepForm } from './ReportStepLayout';

const DEFAULT_VALUES: EcoIndustrialReportValues = {
  eipKnowledge: 'well_known',
  leadershipInterest: 'high',
  readinessJoin: 'yes',
  readinessReason: '',
  supportNeeds: ['finance', 'technology', 'policy'],
};

export function ReportEcoIndustrialStep() {
  const { continueToNextStep, isPending, isSaving, saveDraft, saved } =
    useReportActions(REPORT_STEP_HREFS.wastewater);
  const form = useForm<EcoIndustrialReportValues>({
    defaultValues: DEFAULT_VALUES,
    mode: 'onBlur',
    resolver: zodResolver(ecoIndustrialReportSchema),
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
      completedSteps={['general', 'materials', 'energy']}
      currentStep="water"
      description="Đánh giá mức độ am hiểu chính sách và định hướng chiến lược chuyển đổi xanh của lãnh đạo doanh nghiệp."
      footer={
        <p className="text-xs leading-relaxed text-slate-500">
          Dữ liệu được tổng hợp để đánh giá mức độ sẵn sàng tham gia mô hình KCN
          sinh thái theo Nghị định 35/2022/NĐ-CP.
        </p>
      }
      title="Khảo sát KCN Sinh thái Đà Nẵng"
    >
      <section className="mx-auto max-w-3xl space-y-1 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-emerald-700">
            Bước 4 / 9
          </span>
          <span className="text-xs text-slate-500">
            Khung đánh giá định lượng UNIDO &amp; NĐ 35/2022/NĐ-CP
          </span>
        </div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          Bước 4: Nhận thức &amp; Sẵn sàng Chuyển đổi Mô hình KCN Sinh thái
        </h2>
      </section>
      <FormProvider {...form}>
        <ReportStepForm onSubmit={form.handleSubmit(continueToNextStep)}>
          <ReportSection title="1. Nhận thức & Mức độ quan tâm">
            <ReportRadioGroup
              help="Định nghĩa theo Điều 32 Nghị định 35/2022/NĐ-CP."
              label="Doanh nghiệp đã biết hoặc tiếp cận thông tin về mô hình KCN sinh thái chưa?"
              name="eipKnowledge"
              onChange={(value) =>
                form.setValue(
                  'eipKnowledge',
                  value as EcoIndustrialReportValues['eipKnowledge'],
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
                  value as EcoIndustrialReportValues['leadershipInterest'],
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

          <ReportSection title="2. Sẵn sàng tham gia">
            <ReportRadioGroup
              label="DN có sẵn sàng tham gia quản lý và chuyển đổi theo mô hình KCN sinh thái không?"
              name="readinessJoin"
              onChange={(value) =>
                form.setValue(
                  'readinessJoin',
                  value as EcoIndustrialReportValues['readinessJoin'],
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
                  nextValue as EcoIndustrialReportValues['supportNeeds'],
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
              Đã lưu bước 4 trên giao diện
            </p>
          ) : null}
          <ReportActionBar
            backHref={REPORT_STEP_HREFS.energy as Route}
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
