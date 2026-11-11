'use client';

import type { WaterReuseReportValues } from '../schemas/report-step-water-reuse';
import {
  ReportCheckboxGroup,
  ReportRadioGroup,
  ReportSection,
} from './ReportFormPrimitives';

const PURPOSE_OPTIONS = [
  { label: 'Vệ sinh sàn xưởng & rửa bãi', value: 'floor_cleaning' },
  { label: 'Tưới cây xanh & Thảm thực vật', value: 'landscaping' },
  { label: 'Làm mát tháp giải nhiệt', value: 'cooling_tower' },
  { label: 'Cấp lại dây chuyền chính', value: 'main_production' },
  { label: 'Hồ điều hòa & Nước cứu hỏa', value: 'fire_water' },
  { label: 'Khác', value: 'other' },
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
  {
    label:
      'Vướng mắc tiêu chuẩn nghiệm thu và trách nhiệm liên đới môi trường khi xảy ra sự cố',
    value: 'standards',
  },
] as const;

type Props = {
  purposes: WaterReuseReportValues['reusePurposes'];
  qualityStandards: WaterReuseReportValues['qualityStandards'];
  pilotReadiness: WaterReuseReportValues['pilotReadiness'];
  obstacles: WaterReuseReportValues['obstacles'];
  onPurposesChange: (value: string[]) => void;
  onQualityChange: (value: string[]) => void;
  onReadinessChange: (value: string) => void;
  onObstaclesChange: (value: string[]) => void;
};

export function ReportWaterReuseOptions({
  purposes,
  qualityStandards,
  pilotReadiness,
  obstacles,
  onPurposesChange,
  onQualityChange,
  onReadinessChange,
  onObstaclesChange,
}: Props) {
  return (
    <>
      <ReportSection title="Mục đích & chất lượng nước tái sử dụng">
        <ReportCheckboxGroup
          label="Mục đích tái sử dụng nước sau xử lý"
          onChange={onPurposesChange}
          options={PURPOSE_OPTIONS}
          value={purposes}
        />
        <ReportCheckboxGroup
          label="Chất lượng nước tái sử dụng mong muốn"
          onChange={onQualityChange}
          options={QUALITY_OPTIONS}
          value={qualityStandards}
        />
      </ReportSection>
      <ReportSection title="Mức độ sẵn sàng thí điểm">
        <ReportRadioGroup
          label="DN có sẵn sàng tham gia thí điểm mô hình tuần hoàn nước thải?"
          name="pilotReadiness"
          onChange={onReadinessChange}
          options={READINESS_OPTIONS}
          required
          value={pilotReadiness}
        />
      </ReportSection>
      {pilotReadiness === 'not_ready' ? (
        <ReportSection title="Các trở ngại / khó khăn lớn nhất">
          <ReportCheckboxGroup
            label="Lý do DN chưa sẵn sàng tái sử dụng nước"
            onChange={onObstaclesChange}
            options={OBSTACLE_OPTIONS}
            value={obstacles}
          />
        </ReportSection>
      ) : null}
    </>
  );
}
