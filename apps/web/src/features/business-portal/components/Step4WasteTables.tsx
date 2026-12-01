'use client';

import {
  type FieldArrayWithId,
  type UseFieldArrayAppend,
  type UseFieldArrayRemove,
  type UseFormRegister,
  useFieldArray,
  useFormContext,
} from 'react-hook-form';

import type {
  OrdinaryWasteGroupKey,
  Step4SolidWasteValues,
} from '../schemas/step4-solid-waste';
import { ReportTableHead } from './ReportTableHead';

export function OrdinaryGroupTable({
  title,
  groupKey,
}: {
  title: string;
  groupKey: OrdinaryWasteGroupKey;
}) {
  const { control, register } = useFormContext<Step4SolidWasteValues>();
  const base = `ordinaryGroups.${groupKey}.rows` as const;
  const { fields, append, remove } = useFieldArray({ control, name: base });

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-slate-800">{title}</h4>
        <button
          className="text-sm font-medium text-emerald-700"
          onClick={() => append({ category: '', amount: 0, handling: '' })}
          type="button"
        >
          + Thêm dòng
        </button>
      </div>
      <div className="overflow-x-auto rounded-md border">
        <table className="w-full min-w-[620px] text-left text-sm">
          <ReportTableHead
            columns={[
              { id: 'category', label: 'Tên loại chất thải' },
              { id: 'amount', label: 'Khối lượng (kg/tháng)' },
              { id: 'handling', label: 'Biện pháp thu gom, xử lý' },
              { id: 'actions' },
            ]}
          />
          <tbody className="divide-y">
            {fields.length === 0 ? (
              <tr>
                <td
                  className="px-3 py-3 text-center text-slate-400"
                  colSpan={4}
                >
                  Chưa có dòng nào
                </td>
              </tr>
            ) : null}
            {fields.map((field, index) => (
              <tr key={field.id}>
                <td className="px-3 py-2">
                  <input
                    aria-label={`${title} - tên loại chất thải ${index + 1}`}
                    className="w-full rounded border px-2 py-1.5"
                    placeholder="Tên loại chất thải"
                    {...register(`${base}.${index}.category`)}
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    aria-label={`${title} - khối lượng ${index + 1}`}
                    className="w-28 rounded border px-2 py-1.5"
                    step="0.01"
                    type="number"
                    {...register(`${base}.${index}.amount`, {
                      valueAsNumber: true,
                    })}
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    aria-label={`${title} - biện pháp xử lý ${index + 1}`}
                    className="w-full rounded border px-2 py-1.5"
                    placeholder="Biện pháp xử lý"
                    {...register(`${base}.${index}.handling`)}
                  />
                </td>
                <td className="px-3 py-2">
                  <button
                    aria-label={`Xóa ${title} dòng ${index + 1}`}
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
    </section>
  );
}

export function HazardousTable({
  fields,
  register,
  append,
  remove,
}: {
  fields: readonly FieldArrayWithId<Step4SolidWasteValues, 'hazardousRows'>[];
  register: UseFormRegister<Step4SolidWasteValues>;
  append: UseFieldArrayAppend<Step4SolidWasteValues, 'hazardousRows'>;
  remove: UseFieldArrayRemove;
}) {
  const title = 'Bảng CTR nguy hại có tiềm năng tái chế / cộng sinh';

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
        <button
          className="text-sm font-medium text-emerald-700"
          onClick={() => append({ category: '', amount: 0, handling: '' })}
          type="button"
        >
          + Thêm dòng
        </button>
      </div>
      <div className="overflow-x-auto rounded-md border">
        <table className="w-full min-w-[620px] text-left text-sm">
          <ReportTableHead
            columns={[
              { id: 'category', label: 'Tên loại chất thải' },
              { id: 'amount', label: 'Khối lượng (kg/tháng)' },
              { id: 'handling', label: 'Biện pháp thu gom, xử lý' },
              { id: 'actions' },
            ]}
          />
          <tbody className="divide-y">
            {fields.map((field, index) => (
              <tr key={field.id}>
                <td className="px-3 py-2">
                  <input
                    className="w-full rounded border px-2 py-1.5"
                    placeholder="Tên loại chất thải"
                    {...register(`hazardousRows.${index}.category`)}
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    className="w-28 rounded border px-2 py-1.5"
                    step="0.01"
                    type="number"
                    {...register(`hazardousRows.${index}.amount`, {
                      valueAsNumber: true,
                    })}
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    className="w-full rounded border px-2 py-1.5"
                    placeholder="Biện pháp xử lý"
                    {...register(`hazardousRows.${index}.handling`)}
                  />
                </td>
                <td className="px-3 py-2">
                  <button
                    aria-label={`Xóa ${title} ${index + 1}`}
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
    </section>
  );
}

export function EquipmentTable({
  fields,
  register,
  append,
  remove,
}: {
  fields: readonly FieldArrayWithId<Step4SolidWasteValues, 'equipment'>[];
  register: UseFormRegister<Step4SolidWasteValues>;
  append: UseFieldArrayAppend<Step4SolidWasteValues, 'equipment'>;
  remove: UseFieldArrayRemove;
}) {
  return (
    <section className="space-y-3">
      <h3 className="text-sm font-semibold text-slate-800">
        Bảng kê thiết bị &amp; dụng cụ chứa đựng chất thải
      </h3>
      <div className="overflow-x-auto rounded-md border">
        <table className="w-full min-w-[620px] text-left text-sm">
          <ReportTableHead
            columns={[
              { id: 'name', label: 'Tên thiết bị / Dung tích' },
              { id: 'ordinaryCount', label: 'Thông thường' },
              { id: 'hazardousCount', label: 'Nguy hại' },
              { id: 'note', label: 'Ghi chú' },
              { id: 'actions' },
            ]}
          />
          <tbody className="divide-y">
            {fields.map((field, index) => (
              <tr key={field.id}>
                <td className="px-3 py-2">
                  <input
                    className="w-full rounded border px-2 py-1.5"
                    {...register(`equipment.${index}.name`)}
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    className="w-24 rounded border px-2 py-1.5"
                    type="number"
                    {...register(`equipment.${index}.ordinaryCount`, {
                      valueAsNumber: true,
                    })}
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    className="w-24 rounded border px-2 py-1.5"
                    type="number"
                    {...register(`equipment.${index}.hazardousCount`, {
                      valueAsNumber: true,
                    })}
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    className="w-full rounded border px-2 py-1.5"
                    placeholder="Ghi chú"
                    {...register(`equipment.${index}.note`)}
                  />
                </td>
                <td className="px-3 py-2">
                  <button
                    aria-label={`Xóa thiết bị ${index + 1}`}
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
          append({ name: '', ordinaryCount: 0, hazardousCount: 0, note: '' })
        }
        type="button"
      >
        + Thêm thiết bị lưu trữ khác
      </button>
    </section>
  );
}
