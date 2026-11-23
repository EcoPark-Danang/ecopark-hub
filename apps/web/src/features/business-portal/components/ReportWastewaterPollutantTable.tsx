import type {
  FieldArrayWithId,
  UseFieldArrayAppend,
  UseFieldArrayRemove,
  UseFormRegister,
} from 'react-hook-form';

import type { Step3WastewaterReuseValues } from '../schemas/step3-wastewater-reuse';

// An empty cell is a missing value, stored as NULL (contract 6.3).
function toPollutantValue(value: unknown): number | null {
  if (value === '' || value === null || value === undefined) return null;
  return Number(value);
}

type PollutantField = FieldArrayWithId<
  Step3WastewaterReuseValues,
  'pollutants',
  'id'
>;

export function ReportWastewaterPollutantTable({
  fields,
  register,
  append,
  remove,
}: {
  fields: PollutantField[];
  register: UseFormRegister<Step3WastewaterReuseValues>;
  append: UseFieldArrayAppend<Step3WastewaterReuseValues, 'pollutants'>;
  remove: UseFieldArrayRemove;
}) {
  return (
    <div className="space-y-2">
      <div className="overflow-x-auto rounded border border-slate-100">
        <table className="w-full min-w-[720px] text-left text-xs">
          <thead className="border-b border-slate-100 bg-muted text-muted-foreground">
            <tr>
              <th className="px-3 py-2">Chỉ tiêu / Thông số</th>
              <th className="w-16 px-3 py-2">Đơn vị</th>
              <th className="w-24 px-3 py-2">Đầu vào</th>
              <th className="w-24 px-3 py-2">Sau xử lý</th>
              <th className="px-3 py-2">Quy chuẩn/ Ghi chú</th>
              <th className="w-16 px-3 py-2 text-center">Xóa</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {fields.map((field, index) => (
              <tr key={field.id}>
                <td className="px-3 py-2">
                  <input
                    className="w-full rounded border px-1.5 py-1 text-xs"
                    {...register(`pollutants.${index}.parameter` as const)}
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    className="w-14 rounded border px-1.5 py-1 text-xs"
                    {...register(`pollutants.${index}.unit` as const)}
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    aria-label={`Đầu vào của ${field.parameter || 'chỉ tiêu mới'}`}
                    className="w-20 rounded border px-1.5 py-1 text-xs"
                    min={0}
                    step="0.0001"
                    type="number"
                    {...register(`pollutants.${index}.influent` as const, {
                      setValueAs: toPollutantValue,
                    })}
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    aria-label={`Sau xử lý của ${field.parameter || 'chỉ tiêu mới'}`}
                    className="w-20 rounded border px-1.5 py-1 text-xs"
                    min={0}
                    step="0.0001"
                    type="number"
                    {...register(`pollutants.${index}.effluent` as const, {
                      setValueAs: toPollutantValue,
                    })}
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    className="w-full rounded border px-1.5 py-1 text-xs"
                    {...register(`pollutants.${index}.standard` as const)}
                  />
                </td>
                <td className="px-3 py-2 text-center">
                  <button
                    aria-label={`Xóa chỉ tiêu ${field.parameter || 'mới'}`}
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
        onClick={() =>
          append({
            parameter: '',
            unit: 'mg/L',
            influent: null,
            effluent: null,
            standard: '',
          })
        }
        type="button"
      >
        + Thêm chỉ tiêu ô nhiễm khác
      </button>
    </div>
  );
}
