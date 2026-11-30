import type {
  FieldArrayWithId,
  UseFieldArrayAppend,
  UseFieldArrayRemove,
  UseFormRegister,
} from 'react-hook-form';

import type { Step3WastewaterReuseValues } from '../schemas/step3-wastewater-reuse';

type TreatmentField = FieldArrayWithId<
  Step3WastewaterReuseValues,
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
  register: UseFormRegister<Step3WastewaterReuseValues>;
  append: UseFieldArrayAppend<Step3WastewaterReuseValues, 'treatmentSystems'>;
  remove: UseFieldArrayRemove;
}) {
  return (
    <div className="space-y-2">
      <div className="overflow-x-auto rounded border border-slate-100">
        <table className="w-full min-w-[360px] text-left text-xs">
          <thead className="border-b border-slate-100 bg-muted text-muted-foreground">
            <tr>
              <th className="px-3 py-2">Hệ thống XLNT</th>
              <th className="w-[40%] px-3 py-2">Công suất (m³/ngày đêm)</th>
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
                    className="w-full min-w-0 rounded border px-1.5 py-1 text-xs"
                    step="0.01"
                    type="number"
                    {...register(
                      `treatmentSystems.${index}.capacity` as const,
                      {
                        setValueAs: (value: string) => Number(value),
                      },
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
        onClick={() => append({ name: '', capacity: 0 })}
        type="button"
      >
        + Thêm hệ thống xử lý
      </button>
    </div>
  );
}
