'use client';

import type { ReactNode } from 'react';

import { Inbox, type LucideIcon } from 'lucide-react';

type DataTableEmptyStateProps = {
  title?: string | undefined;
  description?: string | undefined;
  icon?: LucideIcon | undefined;
  action?: ReactNode | undefined;
};

export function DataTableEmptyState({
  title = 'Không tìm thấy dữ liệu',
  description = 'Hiện tại chưa có bản ghi nào hoặc các tiêu chí tìm kiếm không khớp.',
  icon: Icon = Inbox,
  action,
}: DataTableEmptyStateProps) {
  return (
    <div
      data-testid="data-table-empty"
      className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-card p-12 text-center"
    >
      <div className="mb-3 rounded-full bg-muted p-4 text-muted-foreground">
        <Icon className="size-8" />
      </div>
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        {description}
      </p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
