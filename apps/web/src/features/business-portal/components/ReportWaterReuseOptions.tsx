'use client';

import { useFormContext, useFormState, useWatch } from 'react-hook-form';

import { Input } from '@/components/ui/input';

import type { Step3WastewaterReuseValues } from '../schemas/step3-wastewater-reuse';
import { ReportCheckboxGroup, ReportRadioGroup } from './ReportFormPrimitives';
import { ReportNumberField } from './ReportNumberField';

type QualityStandard = Step3WastewaterReuseValues['qualityStandards'][number];

const PURPOSE_OPTIONS = [
  { label: 'Vệ sinh sàn xưởng & rửa bãi', value: 'floor_cleaning' },
  { label: 'Tưới cây xanh & Thảm thực vật', value: 'landscaping' },
  { label: 'Làm mát tháp giải nhiệt', value: 'cooling_tower' },
  { label: 'Cấp lại dây chuyền chính', value: 'main_production' },
  { label: 'Hồ điều hòa & Nước cứu hỏa', value: 'fire_water' },
  { label: 'Khác:', value: 'other' },
] as const;

const QUALITY_OPTIONS = [
  {
    label: 'Theo thông số chất lượng ô nhiễm (TSS, BOD, COD...)',
    value: 'pollutant_parameters',
  },
  {
    label: 'Theo quy định, quy chuẩn chuyên ngành hoặc tiêu chuẩn nội bộ',
    value: 'industry_standard',
  },
  { label: 'Yêu cầu chất lượng đặc thù khác', value: 'special' },
] as const;

const QUALITY_INPUTS = {
  pollutant_parameters: {
    name: 'pollutantQuality',
    ariaLabel: 'Thông số chất lượng ô nhiễm mong muốn',
    placeholder: 'Ví dụ: TSS ≤ 10 mg/L, BOD₅ ≤ 15 mg/L, COD ≤ 30 mg/L...',
  },
  industry_standard: {
    name: 'industryQuality',
    ariaLabel: 'Quy chuẩn hoặc tiêu chuẩn nội bộ áp dụng',
    placeholder:
      'Ví dụ: QCVN 40:2011/BTNMT (Cột A), QCVN 08-MT:2015/BTNMT, tiêu chuẩn làm mát tuần hoàn...',
  },
  special: {
    name: 'specialQuality',
    ariaLabel: 'Chi tiết yêu cầu chất lượng đặc thù',
    placeholder:
      'Ghi rõ các chỉ tiêu đặc thù khác (Độ dẫn điện EC, TDS, độ cứng, kim loại nặng...)...',
  },
} as const satisfies Record<QualityStandard, unknown>;

const READINESS_OPTIONS = [
  {
    label: 'Rất sẵn sàng (Có thể bắt đầu ngay trong Quý III/2026)',
    value: 'ready_now',
  },
  {
    label: 'Sẵn sàng nếu có hỗ trợ kỹ thuật / tài chính từ UNIDO & TP Đà Nẵng',
    value: 'support_needed',
  },
  { label: 'Đang cân nhắc (Cần báo cáo Ban Giám Đốc)', value: 'considering' },
  { label: 'Không', value: 'not_ready' },
] as const;

const OBSTACLE_OPTIONS = [
  {
    label: 'Chi phí đầu tư trạm lọc thứ cấp & mạng đường ống tuần hoàn quá cao',
    value: 'investment_cost',
  },
  {
    label: 'Chưa bảo đảm độ ổn định chất lượng nước tái chế liên tục 24/7',
    value: 'quality_stability',
  },
  {
    label:
      'Thiếu công nghệ / giải pháp kỹ thuật phù hợp với đặc thù dòng nước thải',
    value: 'technology',
  },
  { label: 'Khác:', value: 'other' },
] as const;

export function ReportWaterReuseOptions() {
  const { control, register, setValue } =
    useFormContext<Step3WastewaterReuseValues>();
  const { errors } = useFormState({ control });
  const [purposes, qualityStandards, pilotReadiness, obstacles] = useWatch({
    control,
    name: ['reusePurposes', 'qualityStandards', 'pilotReadiness', 'obstacles'],
  });

  return (
    <div className="space-y-7">
      <ReportNumberField<Step3WastewaterReuseValues>
        inputClassName="max-w-[340px]"
        label="Lưu lượng mong muốn tái sử dụng (ước tính)"
        name="reuseVolume"
        required
        unit="m³/ngày"
      />

      <ReportCheckboxGroup
        error={errors.reusePurposes?.message}
        label="Mục đích tái sử dụng nước sau xử lý"
        onChange={(value) =>
          setValue(
            'reusePurposes',
            value as Step3WastewaterReuseValues['reusePurposes'],
            { shouldValidate: true },
          )
        }
        options={PURPOSE_OPTIONS}
        renderAddon={(value) =>
          value === 'other' ? (
            <Input
              aria-label="Mục đích tái sử dụng khác"
              className="h-8 flex-1"
              placeholder="Ghi rõ mục đích..."
              {...register('reusePurposeOther')}
            />
          ) : null
        }
        required
        value={purposes}
      />

      <ReportCheckboxGroup
        addonPlacement="below"
        columns={1}
        error={errors.qualityStandards?.message}
        label="Chất lượng nước tái sử dụng mong muốn"
        onChange={(value) =>
          setValue(
            'qualityStandards',
            value as Step3WastewaterReuseValues['qualityStandards'],
            { shouldValidate: true },
          )
        }
        options={QUALITY_OPTIONS}
        renderAddon={(value) => {
          const input = QUALITY_INPUTS[value as QualityStandard];
          return (
            <Input
              aria-label={input.ariaLabel}
              className="h-9"
              placeholder={input.placeholder}
              {...register(input.name)}
            />
          );
        }}
        required
        value={qualityStandards}
      />

      <ReportNumberField<Step3WastewaterReuseValues>
        inputClassName="max-w-[224px]"
        label="Chi phí tối đa DN chấp nhận chi trả cho nước tái sử dụng"
        name="maxReuseCost"
        required
        unit="VNĐ/m³"
      />

      <div className="space-y-4">
        <ReportRadioGroup
          label="DN có sẵn sàng tham gia thí điểm mô hình tuần hoàn nước thải?"
          name="pilotReadiness"
          onChange={(value) =>
            setValue(
              'pilotReadiness',
              value as Step3WastewaterReuseValues['pilotReadiness'],
            )
          }
          options={READINESS_OPTIONS}
          orientation="vertical"
          required
          value={pilotReadiness}
        />

        {pilotReadiness === 'not_ready' ? (
          <div className="pl-6">
            <ReportCheckboxGroup
              columns={1}
              label="Các trở ngại / khó khăn lớn nhất của DN đối với việc tái sử dụng nước"
              onChange={(value) =>
                setValue(
                  'obstacles',
                  value as Step3WastewaterReuseValues['obstacles'],
                )
              }
              options={OBSTACLE_OPTIONS}
              renderAddon={(value) =>
                value === 'other' ? (
                  <Input
                    aria-label="Trở ngại khác"
                    className="h-9 flex-1"
                    placeholder="Nhập lý do / trở ngại khác..."
                    {...register('obstaclesOther')}
                  />
                ) : null
              }
              value={obstacles}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
