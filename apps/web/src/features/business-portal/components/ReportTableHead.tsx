import type { ReactNode } from 'react';

export type ReportTableColumn = {
  id: string;
  label?: ReactNode;
};

export function ReportTableHead({
  columns,
}: {
  columns: readonly ReportTableColumn[];
}) {
  return (
    <thead className="bg-slate-50 text-xs text-slate-500">
      <tr>
        {columns.map((column) => (
          <th className="px-3 py-2" key={column.id}>
            {column.label}
          </th>
        ))}
      </tr>
    </thead>
  );
}
