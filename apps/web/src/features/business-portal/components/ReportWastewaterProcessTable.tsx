import type {
  FieldArrayWithId,
  UseFieldArrayAppend,
  UseFieldArrayRemove,
  UseFormRegister,
} from 'react-hook-form';

import type { WastewaterReportValues } from '../schemas/report-step-wastewater';

type ProcessField = FieldArrayWithId<
  WastewaterReportValues,
  'processRows',
  'id'
>;

export function ReportWastewaterProcessTable({
  fields,
  register,
  append,
  remove,
  columns = 'full',
}: {
  columns?: 'full' | 'basic' | undefined;
  fields: ProcessField[];
  register: UseFormRegister<WastewaterReportValues>;
  append: UseFieldArrayAppend<WastewaterReportValues, 'processRows'>;
  remove: UseFieldArrayRemove;
}) {
  const full = columns === 'full';

  return (
    <div className="space-y-2">
      <div className="overflow-x-auto rounded border border-slate-100">
        <table
          className={`w-full text-left text-xs ${full ? 'min-w-[650px]' : 'min-w-[360px]'}`}
        >
          <thead className="border-b border-slate-100 bg-muted text-muted-foreground">
            <tr>
              <th className="px-3 py-2">Công đoạn phát sinh</th>
              <th className={`px-3 py-2 ${full ? 'w-[18%]' : 'w-[28%]'}`}>
                Tỷ lệ tổng lưu lượng (%)
              </th>
              {full ? (
                <>
                  <th className="w-28 px-3 py-2">Lưu lượng (m³/ng)</th>
                  <th className="px-3 py-2">Tính chất đặc thù dòng thải</th>
                </>
              ) : null}
              <th className="w-16 px-3 py-2 text-center">Xóa</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {fields.map((field, index) => (
              <tr key={field.id}>
                <td className="px-3 py-2">
                  <input
                    className="w-full rounded border px-1.5 py-1 text-xs"
                    placeholder="Công đoạn mới..."
                    {...register(`processRows.${index}.stage` as const)}
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    className="w-full min-w-0 rounded border px-1.5 py-1 text-xs"
                    type="number"
                    {...register(`processRows.${index}.percentage` as const, {
                      setValueAs: (value: string) => Number(value),
                    })}
                  />
                </td>
                {full ? (
                  <>
                    <td className="px-3 py-2 font-semibold text-emerald-700">
                      -
                    </td>
                    <td className="px-3 py-2">
                      <input
                        className="w-full rounded border px-1.5 py-1 text-xs"
                        placeholder="Tính chất dòng thải..."
                        {...register(
                          `processRows.${index}.characteristic` as const,
                        )}
                      />
                    </td>
                  </>
                ) : null}
                <td className="px-3 py-2 text-center">
                  <button
                    aria-label={`Xóa công đoạn ${field.stage || 'mới...'}`}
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
        onClick={() => append({ stage: '', percentage: 0, characteristic: '' })}
        type="button"
      >
        + Thêm công đoạn phát sinh
      </button>
    </div>
  );
}
