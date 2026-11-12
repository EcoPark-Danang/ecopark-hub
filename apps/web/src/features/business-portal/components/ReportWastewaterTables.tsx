import type { ReactNode } from 'react';

import type {
  UseFieldArrayAppend,
  UseFieldArrayRemove,
  UseFormRegister,
} from 'react-hook-form';

import type { WastewaterReportValues } from '../schemas/report-step-wastewater';
import { ReportSubsection } from './ReportFormPrimitives';
import { ReportWastewaterPollutantTable } from './ReportWastewaterPollutantTable';
import { ReportWastewaterProcessTable } from './ReportWastewaterProcessTable';
import { ReportWastewaterTreatmentTable } from './ReportWastewaterTreatmentTable';

export function ReportWastewaterTables({
  processFields,
  treatmentFields,
  pollutantFields,
  register,
  appendProcess,
  removeProcess,
  appendTreatment,
  removeTreatment,
  appendPollutant,
  removePollutant,
  processColumns,
  processIntro,
  processSummary,
  treatmentIntro,
  treatmentSummary,
}: {
  processColumns?: 'full' | 'basic' | undefined;
  processIntro?: ReactNode;
  processSummary?: ReactNode;
  treatmentIntro?: ReactNode;
  treatmentSummary?: ReactNode;
  processFields: Parameters<typeof ReportWastewaterProcessTable>[0]['fields'];
  treatmentFields: Parameters<
    typeof ReportWastewaterTreatmentTable
  >[0]['fields'];
  pollutantFields: Parameters<
    typeof ReportWastewaterPollutantTable
  >[0]['fields'];
  register: UseFormRegister<WastewaterReportValues>;
  appendProcess: UseFieldArrayAppend<WastewaterReportValues, 'processRows'>;
  removeProcess: UseFieldArrayRemove;
  appendTreatment: UseFieldArrayAppend<
    WastewaterReportValues,
    'treatmentSystems'
  >;
  removeTreatment: UseFieldArrayRemove;
  appendPollutant: UseFieldArrayAppend<WastewaterReportValues, 'pollutants'>;
  removePollutant: UseFieldArrayRemove;
}) {
  return (
    <div className="space-y-6">
      <ReportSubsection
        aside={processSummary}
        title="1. Lưu lượng nước thải phát sinh & Phân bổ theo công đoạn"
      >
        {processIntro}
        <ReportWastewaterProcessTable
          append={appendProcess}
          columns={processColumns}
          fields={processFields}
          register={register}
          remove={removeProcess}
        />
      </ReportSubsection>
      <ReportSubsection
        aside={treatmentSummary}
        title="2. Công suất & Phân bổ hệ thống xử lý nước thải tại chỗ"
      >
        {treatmentIntro}
        <ReportWastewaterTreatmentTable
          append={appendTreatment}
          fields={treatmentFields}
          register={register}
          remove={removeTreatment}
        />
      </ReportSubsection>
      <ReportSubsection title="3. Nồng độ đặc trưng chất ô nhiễm (Dòng vào & Dòng ra)">
        <ReportWastewaterPollutantTable
          append={appendPollutant}
          fields={pollutantFields}
          register={register}
          remove={removePollutant}
        />
      </ReportSubsection>
    </div>
  );
}
