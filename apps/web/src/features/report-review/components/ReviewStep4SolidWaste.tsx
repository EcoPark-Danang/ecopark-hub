import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

import type {
  ReviewSolidWasteGroup,
  ReviewSolidWasteRow,
  ReviewStep4SolidWasteData,
  ReviewStorageEquipment,
  ReviewWasteCollection,
} from '../types';
import { EMPTY_VALUE, formatReviewNumber } from '../utils/format';

const GROUPS: { key: ReviewSolidWasteGroup; label: string }[] = [
  { key: 'organic', label: 'Nhóm Hữu cơ' },
  { key: 'recyclable', label: 'Nhóm Tái chế' },
  { key: 'production_scrap', label: 'Phế phẩm sản xuất' },
  { key: 'other', label: 'Nhóm Khác' },
];

function withUnit(value: number | null, unit: string) {
  return value === null ? EMPTY_VALUE : `${formatReviewNumber(value)} ${unit}`;
}

function MutedText({ children }: { children: ReactNode }) {
  return (
    <span className="text-[13px] italic leading-5 text-slate-500">
      {children}
    </span>
  );
}

function SectionCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-[4px] border border-slate-200 bg-white p-5">
      <h3 className="text-sm font-semibold leading-5 text-slate-900">
        {title}
      </h3>
      {children}
    </section>
  );
}

/** Bordered grid; 1px gaps over a slate background draw the rules. */
function RuledGrid({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-[4px] border border-slate-200">
      <dl className={cn('grid gap-px bg-slate-200', className)}>{children}</dl>
    </div>
  );
}

const LABEL_CELL = 'bg-slate-50 px-4 py-3 text-[13px] leading-5 text-slate-500';
const VALUE_CELL =
  'min-w-0 break-words bg-white px-4 py-3 text-[13px] leading-5 text-slate-800';

function TotalCell({ label, value }: { label: string; value: number | null }) {
  return (
    <div className="flex flex-col bg-white">
      <dt className="border-b border-slate-200 bg-slate-50 px-4 py-3 text-[13px] font-semibold leading-5 text-slate-600">
        {label}
      </dt>
      <dd className="px-4 py-3 leading-6">
        {value === null ? (
          <span className="text-slate-500">{EMPTY_VALUE}</span>
        ) : (
          <>
            <span className="text-base font-bold text-slate-900">
              {formatReviewNumber(value)}
            </span>{' '}
            <span className="text-xs text-slate-500">tấn/tháng</span>
          </>
        )}
      </dd>
    </div>
  );
}

function Totals({ totals }: Pick<ReviewStep4SolidWasteData, 'totals'>) {
  return (
    <SectionCard title="1. Tổng lượng CTR phát sinh trung bình / tháng">
      <RuledGrid className="md:grid-cols-3">
        <TotalCell
          label="CTR thông thường"
          value={totals.ordinaryTonsPerMonth}
        />
        <TotalCell
          label="Chất thải rắn nguy hại (CTNH)"
          value={totals.hazardousTonsPerMonth}
        />
        <TotalCell
          label="Phụ phẩm / CTR khác"
          value={totals.otherTonsPerMonth}
        />
      </RuledGrid>
    </SectionCard>
  );
}

const TH =
  'whitespace-nowrap border-b border-r border-slate-200 bg-slate-50 px-4 py-3 text-left text-[13px] font-semibold leading-5 text-slate-700 last:border-r-0';
const TD =
  'border-b border-r border-slate-100 px-4 py-3 text-[13px] leading-5 text-slate-800 last:border-r-0';

function TableFrame({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-[4px] border border-slate-200">
      <table className="w-full min-w-[760px] border-collapse [&_tbody_tr:last-child>td]:border-b-0">
        {children}
      </table>
    </div>
  );
}

function OrdinaryWasteTable({
  ordinaryGroups,
}: Pick<ReviewStep4SolidWasteData, 'ordinaryGroups'>) {
  return (
    <SectionCard title="2. Bảng kê lượng CTR thông thường điển hình phát sinh">
      <TableFrame>
        <thead>
          <tr>
            <th className={cn(TH, 'w-44')} scope="col">
              Phân loại nhóm
            </th>
            <th className={TH} scope="col">
              Dòng chất thải phát sinh
            </th>
            <th className={cn(TH, 'text-right')} scope="col">
              Khối lượng phát sinh (kg/tháng)
            </th>
            <th className={TH} scope="col">
              Hình thức quản lý & xử lý
            </th>
          </tr>
        </thead>
        <tbody>
          {GROUPS.map(({ key, label }) => {
            const rows = ordinaryGroups[key];
            const groupCell = (
              <th
                className={cn(
                  TD,
                  'bg-slate-50/60 align-top font-normal text-slate-600',
                )}
                rowSpan={Math.max(rows.length, 1)}
                scope="rowgroup"
              >
                {label}
              </th>
            );

            if (rows.length === 0) {
              return (
                <tr key={key}>
                  {groupCell}
                  <td className={TD} colSpan={3}>
                    <MutedText>Chưa khai báo</MutedText>
                  </td>
                </tr>
              );
            }

            return rows.map((row, index) => (
              <tr key={`${key}-${index}`}>
                {index === 0 ? groupCell : null}
                <td className={TD}>{row.wasteType}</td>
                <td className={cn(TD, 'text-right tabular-nums')}>
                  {formatReviewNumber(row.quantityKgPerMonth)}
                </td>
                <td className={cn(TD, 'text-slate-600')}>
                  {row.treatmentMethod ?? EMPTY_VALUE}
                </td>
              </tr>
            ));
          })}
        </tbody>
      </TableFrame>
    </SectionCard>
  );
}

function HazardousWasteTable({ rows }: { rows: ReviewSolidWasteRow[] }) {
  return (
    <SectionCard title="3. Bảng CTR nguy hại có tiềm năng tái chế / xử lý">
      {rows.length === 0 ? (
        <MutedText>Chưa khai báo CTR nguy hại</MutedText>
      ) : (
        <TableFrame>
          <thead>
            <tr>
              <th className={TH} scope="col">
                Tên dòng CTNH
              </th>
              <th className={cn(TH, 'text-right')} scope="col">
                Lượng phát sinh (kg/tháng)
              </th>
              <th className={TH} scope="col">
                Quy cách lưu giữ & Phương án xử lý
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={`${row.wasteType}-${index}`}>
                <td className={TD}>{row.wasteType}</td>
                <td className={cn(TD, 'text-right tabular-nums')}>
                  {formatReviewNumber(row.quantityKgPerMonth)}
                </td>
                <td className={cn(TD, 'text-slate-600')}>
                  {row.treatmentMethod ?? EMPTY_VALUE}
                </td>
              </tr>
            ))}
          </tbody>
        </TableFrame>
      )}
    </SectionCard>
  );
}

function binCount(count: number | null, kind: 'TT' | 'NH') {
  return `${count === null ? EMPTY_VALUE : formatReviewNumber(count)} thùng (${kind})`;
}

function EquipmentItem({
  equipment,
  fullRow,
}: {
  equipment: ReviewStorageEquipment;
  fullRow: boolean;
}) {
  return (
    <>
      <dt className={LABEL_CELL}>{equipment.binType}</dt>
      <dd className={cn(VALUE_CELL, fullRow && 'lg:col-span-3')}>
        <p>
          {binCount(equipment.ordinaryCount, 'TT')} ·{' '}
          {binCount(equipment.hazardousCount, 'NH')}
        </p>
        {equipment.note ? (
          <p className="text-xs leading-4 text-slate-500">{equipment.note}</p>
        ) : null}
      </dd>
    </>
  );
}

function Storage({ storage }: Pick<ReviewStep4SolidWasteData, 'storage'>) {
  const { equipment } = storage;

  return (
    <SectionCard title="4. Hiện trạng lưu giữ CTR & Thiết bị">
      <RuledGrid className="sm:grid-cols-[minmax(0,200px)_1fr] lg:grid-cols-[minmax(0,200px)_1fr_minmax(0,200px)_1fr]">
        <dt className={LABEL_CELL}>Diện tích khu vực lưu giữ</dt>
        <dd className={cn(VALUE_CELL, 'font-semibold lg:col-span-3')}>
          {withUnit(storage.areaM2, 'm²')}
        </dd>
        {equipment.length === 0 ? (
          <>
            <dt className={LABEL_CELL}>Thiết bị lưu chứa</dt>
            <dd className={cn(VALUE_CELL, 'lg:col-span-3')}>
              <MutedText>Chưa khai báo thiết bị lưu giữ</MutedText>
            </dd>
          </>
        ) : (
          equipment.map((item, index) => (
            <EquipmentItem
              equipment={item}
              fullRow={
                index === equipment.length - 1 && equipment.length % 2 === 1
              }
              key={`${item.binType}-${index}`}
            />
          ))
        )}
      </RuledGrid>
    </SectionCard>
  );
}

function CollectionItem({
  label,
  collection,
}: {
  label: string;
  collection: ReviewWasteCollection;
}) {
  return (
    <>
      <dt className={LABEL_CELL}>{label}</dt>
      <dd className={VALUE_CELL}>
        {collection.isCollected ? (
          <>
            <p>{collection.collectorName ?? EMPTY_VALUE}</p>
            <p className="text-xs leading-5 text-slate-500">
              Tần suất thu gom: {collection.frequency ?? EMPTY_VALUE}
            </p>
          </>
        ) : (
          <MutedText>Chưa thực hiện thu gom, vận chuyển</MutedText>
        )}
      </dd>
    </>
  );
}

function Collection({
  collection,
}: Pick<ReviewStep4SolidWasteData, 'collection'>) {
  return (
    <SectionCard title="5. Hiện trạng hợp đồng thu gom & vận chuyển">
      <RuledGrid className="sm:grid-cols-[minmax(0,200px)_1fr]">
        <CollectionItem
          collection={collection.ordinary}
          label="CTR thông thường"
        />
        <CollectionItem
          collection={collection.hazardous}
          label="CTR nguy hại"
        />
      </RuledGrid>
    </SectionCard>
  );
}

export function ReviewStep4SolidWaste({
  data,
}: {
  data: ReviewStep4SolidWasteData;
}) {
  return (
    <div className="flex flex-col gap-5">
      <Totals totals={data.totals} />
      <OrdinaryWasteTable ordinaryGroups={data.ordinaryGroups} />
      <HazardousWasteTable rows={data.hazardousRecyclables} />
      <Storage storage={data.storage} />
      <Collection collection={data.collection} />
    </div>
  );
}
