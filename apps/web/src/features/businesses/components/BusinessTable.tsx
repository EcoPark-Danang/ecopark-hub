'use client';

import { useMemo } from 'react';

import { Building2, ChevronRight, Eye, Mail, Send } from 'lucide-react';

import {
  DataTable,
  type DataTableColumn,
} from '@/components/shared/data-table';
import { Button } from '@/components/ui/button';

import type { Business } from '../types';
import { BusinessStatusBadge } from './BusinessStatusBadge';

type BusinessTableProps = {
  businesses: Business[];
  selectedIds: number[];
  isLoading?: boolean;
  isFetching?: boolean;
  isError?: boolean;
  onRetryAction?: () => void;
  onToggleSelectAllAction: () => void;
  onToggleSelectRowAction: (id: number) => void;
  onRowClickAction: (business: Business) => void;
  onSendInvitationClickAction: (business: Business) => void;
};

export function BusinessTable({
  businesses,
  selectedIds,
  isLoading = false,
  isFetching = false,
  isError = false,
  onRetryAction,
  onToggleSelectAllAction,
  onToggleSelectRowAction,
  onRowClickAction,
  onSendInvitationClickAction,
}: BusinessTableProps) {
  const columns = useMemo<DataTableColumn<Business>[]>(
    () => [
      {
        id: 'business',
        header: 'Doanh nghiệp',
        width: 'min-w-[260px]',
        cell: (business) => (
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground transition-colors group-hover:text-primary">
                {business.name}
              </span>
              {business.isFdi ? (
                <span className="rounded bg-sky-500/10 px-1.5 py-0.2 text-[10px] font-bold text-sky-700 dark:text-sky-300">
                  FDI
                </span>
              ) : null}
            </div>
            <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
              <span>MST: {business.taxCode}</span>
            </div>
          </div>
        ),
      },
      {
        id: 'zone',
        header: 'Khu công nghiệp',
        width: 'min-w-[180px]',
        cell: (business) => (
          <span className="text-sm font-medium text-foreground/90">
            {business.zoneName}
          </span>
        ),
      },
      {
        id: 'contact',
        header: 'Liên hệ',
        width: 'min-w-[220px]',
        cell: (business) => (
          <div className="space-y-0.5 text-xs">
            {business.email ? (
              <div className="flex max-w-[220px] items-center gap-1.5 truncate font-medium text-foreground">
                <Mail className="size-3.5 shrink-0 text-primary" />
                <span className="truncate">{business.email}</span>
              </div>
            ) : (
              <span className="italic text-destructive">
                Chưa cập nhật email
              </span>
            )}
            {business.phone ? (
              <p className="text-muted-foreground">{business.phone}</p>
            ) : null}
          </div>
        ),
      },
      {
        id: 'status',
        header: 'Trạng thái tài khoản',
        width: 'min-w-[150px]',
        cell: (business) => (
          <BusinessStatusBadge status={business.invitationStatus} />
        ),
      },
      {
        id: 'actions',
        header: 'Thao tác',
        align: 'right',
        width: 'min-w-[160px]',
        cell: (business) => {
          const isUninvited = business.invitationStatus === 'uninvited';
          const isPendingActivation =
            business.invitationStatus === 'invited' ||
            business.invitationStatus === 'expired';

          return (
            <div
              className="flex items-center justify-end gap-1.5"
              onClick={(event) => event.stopPropagation()}
            >
              {isUninvited ? (
                <Button
                  type="button"
                  size="sm"
                  className="h-8 gap-1.5 bg-primary text-xs shadow-xs hover:bg-primary/90"
                  onClick={() => onSendInvitationClickAction(business)}
                >
                  <Send className="size-3.5" />
                  <span>Gửi thư mời</span>
                </Button>
              ) : isPendingActivation ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1.5 border-amber-500/30 text-xs text-amber-700 hover:bg-amber-500/10 dark:text-amber-300"
                  onClick={() => onSendInvitationClickAction(business)}
                >
                  <Send className="size-3.5" />
                  <span>Gửi lại</span>
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 gap-1 text-xs text-muted-foreground hover:text-foreground"
                  onClick={() => onRowClickAction(business)}
                >
                  <Eye className="size-3.5" />
                  <span>Chi tiết</span>
                </Button>
              )}

              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8 text-muted-foreground hover:text-foreground"
                aria-label="Xem chi tiết doanh nghiệp"
                onClick={() => onRowClickAction(business)}
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>
          );
        },
      },
    ],
    [onRowClickAction, onSendInvitationClickAction],
  );

  return (
    <DataTable<Business>
      data={businesses}
      columns={columns}
      getRowId={(business) => business.id}
      isLoading={isLoading}
      isFetching={isFetching}
      isError={isError}
      errorMessage="Không thể tải dữ liệu danh sách doanh nghiệp."
      {...(onRetryAction ? { onRetry: onRetryAction } : {})}
      selectable
      selectedIds={selectedIds}
      onToggleSelectAll={onToggleSelectAllAction}
      onToggleSelectRow={(id) => onToggleSelectRowAction(Number(id))}
      onRowClick={onRowClickAction}
      emptyTitle="Không tìm thấy doanh nghiệp nào"
      emptyDescription="Thử thay đổi từ khóa tìm kiếm hoặc điều chỉnh bộ lọc theo Khu công nghiệp và trạng thái."
      emptyIcon={Building2}
      skeletonRowCount={5}
    />
  );
}
