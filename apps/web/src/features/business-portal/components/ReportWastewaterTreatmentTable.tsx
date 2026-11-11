import type {
  FieldArrayWithId,
  UseFieldArrayAppend,
  UseFieldArrayRemove,
  UseFormRegister,
} from 'react-hook-form';

import type { WastewaterReportValues } from '../schemas/report-step-wastewater';

type TreatmentField = FieldArrayWithId<
  WastewaterReportValues,
  'treatmentSystems',
  'id'
>;

export function ReportWastewaterTreatmentTable({
  fields,
  register,
  append,
  remove,
}: {
  fields: TreatmentField[];
  register: UseFormRegister<WastewaterReportValues>;
  append: UseFieldArrayAppend<WastewaterReportValues, 'treatmentSystems'>;
  remove: UseFieldArrayRemove;
}) {
  return (
    <div className="space-y-2">
      <div className="overflow-x-auto rounded border border-slate-100">
        <table className="w-full min-w-[560px] text-left text-xs">
          <thead className="border-b border-slate-100 bg-muted text-muted-foreground">
            <tr>
              <th className="px-3 py-2">Hệ thống XLNT</th>
              <th className="w-32 px-3 py-2">Công suất (m³/ng.đêm)</th>
              <th className="px-3 py-2">Công nghệ xử lý / Ghi chú</th>
              <th className="w-16 px-3 py-2 text-center">Xóa</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {fields.map((field, index) => (
              <tr key={field.id}>
                <td className="px-3 py-2">
                  <input
                    className="w-full rounded border px-1.5 py-1 text-xs"
                    {...register(`treatmentSystems.${index}.name` as const)}
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    className="w-24 rounded border px-1.5 py-1 text-xs"
                    type="number"
                    {...register(
                      `treatmentSystems.${index}.capacity` as const,
                      {
                        setValueAs: (value: string) => Number(value),
                      },
                    )}
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    className="w-full rounded border px-1.5 py-1 text-xs"
                    {...register(
                      `treatmentSystems.${index}.technology` as const,
                    )}
                  />
                </td>
                <td className="px-3 py-2 text-center">
                  <button
                    aria-label={`Xóa hệ thống ${field.name || 'mới'}`}
                    className="text-slate-400 hover:text-red-500"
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
        className="w-full rounded border border-dashed px-3 py-2 text-sm text-emerald-700 hover:border-emerald-600"
        onClick={() => append({ name: '', capacity: 0, technology: '' })}
        type="button"
      >
        + Thêm hệ thống xử lý
      </button>
    </div>
  );
}
