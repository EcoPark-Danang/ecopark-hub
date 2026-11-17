import type { ReactNode } from 'react';

import type {
  UseFieldArrayAppend,
  UseFieldArrayRemove,
  UseFormRegister,
} from 'react-hook-form';

import type { Step3WastewaterReuseValues } from '../schemas/step3-wastewater-reuse';
import { ReportFieldError, ReportSubsection } from './ReportFormPrimitives';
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
  processIntro,
  processSummary,
  processError,
  treatmentIntro,
  treatmentSummary,
}: {
  processIntro?: ReactNode;
  processSummary?: ReactNode;
  processError?: string | undefined;
  treatmentIntro?: ReactNode;
  treatmentSummary?: ReactNode;
  processFields: Parameters<typeof ReportWastewaterProcessTable>[0]['fields'];
  treatmentFields: Parameters<
    typeof ReportWastewaterTreatmentTable
  >[0]['fields'];
  pollutantFields: Parameters<
    typeof ReportWastewaterPollutantTable
  >[0]['fields'];
  register: UseFormRegister<Step3WastewaterReuseValues>;
  appendProcess: UseFieldArrayAppend<Step3WastewaterReuseValues, 'processRows'>;
  removeProcess: UseFieldArrayRemove;
  appendTreatment: UseFieldArrayAppend<
    Step3WastewaterReuseValues,
    'treatmentSystems'
  >;
  removeTreatment: UseFieldArrayRemove;
  appendPollutant: UseFieldArrayAppend<
    Step3WastewaterReuseValues,
    'pollutants'
  >;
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
          fields={processFields}
          register={register}
          remove={removeProcess}
        />
        <ReportFieldError message={processError} />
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
