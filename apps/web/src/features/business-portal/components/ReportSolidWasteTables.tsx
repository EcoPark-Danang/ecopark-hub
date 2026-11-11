import type {
  FieldArrayWithId,
  UseFieldArrayAppend,
  UseFieldArrayRemove,
  UseFormRegister,
} from 'react-hook-form';

import type { SolidWasteReportValues } from '../schemas/report-step-solid-waste';
import { ReportTableHead } from './ReportTableHead';

type Props = {
  register: UseFormRegister<SolidWasteReportValues>;
  ordinaryFields: readonly FieldArrayWithId<
    SolidWasteReportValues,
    'ordinaryRows'
  >[];
  hazardousFields: readonly FieldArrayWithId<
    SolidWasteReportValues,
    'hazardousRows'
  >[];
  equipmentFields: readonly FieldArrayWithId<
    SolidWasteReportValues,
    'equipment'
  >[];
  appendOrdinary: UseFieldArrayAppend<SolidWasteReportValues, 'ordinaryRows'>;
  removeOrdinary: UseFieldArrayRemove;
  appendHazardous: UseFieldArrayAppend<SolidWasteReportValues, 'hazardousRows'>;
  removeHazardous: UseFieldArrayRemove;
  appendEquipment: UseFieldArrayAppend<SolidWasteReportValues, 'equipment'>;
  removeEquipment: UseFieldArrayRemove;
};

function WasteTable({
  title,
  fields,
  register,
  name,
  append,
  remove,
}: {
  title: string;
  fields: readonly FieldArrayWithId<
    SolidWasteReportValues,
    'ordinaryRows' | 'hazardousRows'
  >[];
  register: UseFormRegister<SolidWasteReportValues>;
  name: 'ordinaryRows' | 'hazardousRows';
  append: UseFieldArrayAppend<
    SolidWasteReportValues,
    'ordinaryRows' | 'hazardousRows'
  >;
  remove: UseFieldArrayRemove;
}) {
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
                    {...register(`${name}.${index}.category`)}
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    className="w-28 rounded border px-2 py-1.5"
                    type="number"
                    {...register(`${name}.${index}.amount`, {
                      valueAsNumber: true,
                    })}
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    className="w-full rounded border px-2 py-1.5"
                    placeholder="Biện pháp xử lý"
                    {...register(`${name}.${index}.handling`)}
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

export function ReportSolidWasteTables({
  register,
  ordinaryFields,
  hazardousFields,
  equipmentFields,
  appendOrdinary,
  removeOrdinary,
  appendHazardous,
  removeHazardous,
  appendEquipment,
  removeEquipment,
}: Props) {
  return (
    <div className="space-y-6">
      <WasteTable
        title="Bảng kê chất thải rắn thông thường điển hình"
        fields={ordinaryFields}
        register={register}
        name="ordinaryRows"
        append={
          appendOrdinary as UseFieldArrayAppend<
            SolidWasteReportValues,
            'ordinaryRows' | 'hazardousRows'
          >
        }
        remove={removeOrdinary}
      />
      <WasteTable
        title="Bảng CTR nguy hại có tiềm năng tái chế / cộng sinh"
        fields={hazardousFields}
        register={register}
        name="hazardousRows"
        append={
          appendHazardous as UseFieldArrayAppend<
            SolidWasteReportValues,
            'ordinaryRows' | 'hazardousRows'
          >
        }
        remove={removeHazardous}
      />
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
              {equipmentFields.map((field, index) => (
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
                      onClick={() => removeEquipment(index)}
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
            appendEquipment({
              name: '',
              ordinaryCount: 0,
              hazardousCount: 0,
              note: '',
            })
          }
          type="button"
        >
          + Thêm thiết bị lưu trữ khác
        </button>
      </section>
    </div>
  );
}
