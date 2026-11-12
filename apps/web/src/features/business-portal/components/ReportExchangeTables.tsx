import type {
  Control,
  UseFieldArrayAppend,
  UseFieldArrayRemove,
  UseFormRegister,
} from 'react-hook-form';
import { Controller } from 'react-hook-form';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import {
  type ByproductExchangeReportValues,
  EXCHANGE_FREQUENCY_OPTIONS,
  EXCHANGE_TYPE_OPTIONS,
} from '../schemas/report-step-byproduct-exchange';
import { ReportTableHead } from './ReportTableHead';

type Register = UseFormRegister<ByproductExchangeReportValues>;

export function ReportExchangePartnersTable({
  register,
  control,
  partnerFields,
  appendPartner,
  removePartner,
}: {
  register: Register;
  control: Control<ByproductExchangeReportValues>;
  partnerFields: readonly { id: string }[];
  appendPartner: UseFieldArrayAppend<
    ByproductExchangeReportValues,
    'exchangePartners'
  >;
  removePartner: UseFieldArrayRemove;
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-800">
          Danh sách đơn vị tiếp nhận / chia sẻ phụ phẩm trong KCN
        </h3>
        <button
          className="text-sm font-medium text-emerald-700"
          onClick={() =>
            appendPartner({
              name: '',
              industry: '',
              volume: '',
              frequency: 'monthly',
              exchangeType: 'commercial',
            })
          }
          type="button"
        >
          + Thêm đối tác
        </button>
      </div>
      {partnerFields.map((field, index) => (
        <div className="space-y-3 rounded-lg border p-4" key={field.id}>
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">
              Đơn vị đối tác #{index + 1}
            </span>
            <button
              aria-label={`Xóa đối tác ${index + 1}`}
              className="text-slate-400 hover:text-red-600"
              onClick={() => removePartner(index)}
              type="button"
            >
              ×
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              className="rounded border px-2.5 py-1.5"
              placeholder="Tên DN đối tác"
              {...register(`exchangePartners.${index}.name`)}
            />
            <input
              className="rounded border px-2.5 py-1.5"
              placeholder="Loại hình sản xuất"
              {...register(`exchangePartners.${index}.industry`)}
            />
            <input
              className="rounded border px-2.5 py-1.5"
              placeholder="Khối lượng"
              {...register(`exchangePartners.${index}.volume`)}
            />
            <Controller
              control={control}
              name={`exchangePartners.${index}.frequency`}
              render={({ field }) => (
                <Select onValueChange={field.onChange} value={field.value}>
                  <SelectTrigger
                    aria-label={`Tần suất trao đổi đối tác ${index + 1}`}
                    className="h-9 rounded border px-2.5 py-1.5"
                    onBlur={field.onBlur}
                    ref={field.ref}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EXCHANGE_FREQUENCY_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            <Controller
              control={control}
              name={`exchangePartners.${index}.exchangeType`}
              render={({ field }) => (
                <Select onValueChange={field.onChange} value={field.value}>
                  <SelectTrigger
                    aria-label={`Hình thức trao đổi đối tác ${index + 1}`}
                    className="h-9 rounded border px-2.5 py-1.5 sm:col-span-2"
                    onBlur={field.onBlur}
                    ref={field.ref}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EXCHANGE_TYPE_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
        </div>
      ))}
    </section>
  );
}

export function ReportDemandTable({
  register,
  demandFields,
  appendDemand,
  removeDemand,
}: {
  register: Register;
  demandFields: readonly { id: string }[];
  appendDemand: UseFieldArrayAppend<
    ByproductExchangeReportValues,
    'demandRows'
  >;
  removeDemand: UseFieldArrayRemove;
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-end">
        <button
          className="text-sm font-medium text-emerald-700"
          onClick={() =>
            appendDemand({ material: '', purpose: '', requirement: '' })
          }
          type="button"
        >
          + Thêm nhu cầu tiếp nhận
        </button>
      </div>
      <div className="overflow-x-auto rounded-md border">
        <table className="w-full min-w-[680px] text-left text-sm">
          <ReportTableHead
            columns={[
              { id: 'material', label: 'Loại phế phẩm / nguyên liệu' },
              { id: 'purpose', label: 'Mục đích sử dụng' },
              { id: 'requirement', label: 'Khối lượng &amp; yêu cầu' },
              { id: 'actions' },
            ]}
          />
          <tbody className="divide-y">
            {demandFields.map((field, index) => (
              <tr key={field.id}>
                <td className="px-3 py-2">
                  <input
                    className="w-full rounded border px-2 py-1.5"
                    {...register(`demandRows.${index}.material`)}
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    className="w-full rounded border px-2 py-1.5"
                    {...register(`demandRows.${index}.purpose`)}
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    className="w-full rounded border px-2 py-1.5"
                    {...register(`demandRows.${index}.requirement`)}
                  />
                </td>
                <td className="px-3 py-2">
                  <button
                    aria-label={`Xóa nhu cầu ${index + 1}`}
                    className="text-slate-400 hover:text-red-600"
                    onClick={() => removeDemand(index)}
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

export function ReportExchangeTables({
  register,
  control,
  partnerFields,
  demandFields,
  appendPartner,
  removePartner,
  appendDemand,
  removeDemand,
}: {
  register: Register;
  control: Control<ByproductExchangeReportValues>;
  partnerFields: readonly { id: string }[];
  demandFields: readonly { id: string }[];
  appendPartner: UseFieldArrayAppend<
    ByproductExchangeReportValues,
    'exchangePartners'
  >;
  removePartner: UseFieldArrayRemove;
  appendDemand: UseFieldArrayAppend<
    ByproductExchangeReportValues,
    'demandRows'
  >;
  removeDemand: UseFieldArrayRemove;
}) {
  return (
    <div className="space-y-5">
      <ReportExchangePartnersTable
        appendPartner={appendPartner}
        control={control}
        partnerFields={partnerFields}
        register={register}
        removePartner={removePartner}
      />
      <ReportDemandTable
        appendDemand={appendDemand}
        demandFields={demandFields}
        register={register}
        removeDemand={removeDemand}
      />
    </div>
  );
}
