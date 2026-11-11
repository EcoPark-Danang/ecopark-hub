import type {
  UseFieldArrayAppend,
  UseFieldArrayRemove,
  UseFormRegister,
} from 'react-hook-form';

import type { WastewaterReportValues } from '../schemas/report-step-wastewater';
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
}: {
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
      <section className="space-y-3">
        <h2 className="border-b border-slate-100 pb-2 text-sm font-bold text-slate-900">
          1. Lưu lượng nước thải phát sinh &amp; Phân bổ theo công đoạn
        </h2>
        <ReportWastewaterProcessTable
          append={appendProcess}
          fields={processFields}
          register={register}
          remove={removeProcess}
        />
      </section>
      <section className="space-y-3">
        <h2 className="border-b border-slate-100 pb-2 text-sm font-bold text-slate-900">
          2. Công suất &amp; Phân bổ hệ thống xử lý nước thải tại chỗ
        </h2>
        <ReportWastewaterTreatmentTable
          append={appendTreatment}
          fields={treatmentFields}
          register={register}
          remove={removeTreatment}
        />
      </section>
      <section className="space-y-3">
        <h2 className="border-b border-slate-100 pb-2 text-sm font-bold text-slate-900">
          3. Nồng độ đặc trưng chất ô nhiễm (Dòng vào &amp; Dòng ra)
        </h2>
        <ReportWastewaterPollutantTable
          append={appendPollutant}
          fields={pollutantFields}
          register={register}
          remove={removePollutant}
        />
      </section>
    </div>
  );
}
