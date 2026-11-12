import type {
  UseFieldArrayAppend,
  UseFieldArrayRemove,
  UseFormRegister,
} from 'react-hook-form';

import type { EmissionsReportValues } from '../schemas/report-step-emissions';
import { ReportTableHead } from './ReportTableHead';

export function ReportEmissionsTable({
  fields,
  register,
  append,
  remove,
}: {
  fields: readonly { id: string }[];
  register: UseFormRegister<EmissionsReportValues>;
  append: UseFieldArrayAppend<EmissionsReportValues, 'pollutants'>;
  remove: UseFieldArrayRemove;
}) {
  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-md border">
        <table className="w-full min-w-[560px] text-left text-sm">
          <ReportTableHead
            columns={[
              { id: 'parameter', label: 'Chỉ tiêu ô nhiễm' },
              { id: 'concentration', label: 'Nồng độ thực tế' },
              { id: 'standard', label: 'QCVN 19 (Cột B)' },
              { id: 'actions' },
            ]}
          />
          <tbody className="divide-y">
            {fields.map((field, index) => (
              <tr key={field.id}>
                <td className="px-3 py-2">
                  <input
                    className="w-full rounded border px-2 py-1.5"
                    {...register(`pollutants.${index}.parameter`)}
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    className="w-28 rounded border px-2 py-1.5"
                    {...register(`pollutants.${index}.concentration`)}
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    className="w-28 rounded border px-2 py-1.5"
                    {...register(`pollutants.${index}.standard`)}
                  />
                </td>
                <td className="px-3 py-2">
                  <button
                    aria-label={`Xóa chỉ tiêu ${index + 1}`}
                    className="text-slate-400 hover:text-red-600"
                    onClick={() => remove(index)}
                    type="button"
                  >
                    ×
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button
        className="w-full rounded border border-dashed py-2 text-sm font-medium text-emerald-700"
        onClick={() =>
          append({ parameter: '', concentration: '', standard: '' })
        }
        type="button"
      >
        + Thêm chỉ tiêu ô nhiễm khác
      </button>
    </div>
  );
}
