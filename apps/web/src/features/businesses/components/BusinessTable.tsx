'use client';

import { Building2, ChevronRight, Eye, Mail, Send } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import type { Business } from '../types';
import { BusinessStatusBadge } from './BusinessStatusBadge';

type BusinessTableProps = {
  businesses: Business[];
  selectedIds: number[];
  onToggleSelectAllAction: () => void;
  onToggleSelectRowAction: (id: number) => void;
  onRowClickAction: (business: Business) => void;
  onSendInvitationClickAction: (business: Business) => void;
};

export function BusinessTable({
  businesses,
  selectedIds,
  onToggleSelectAllAction,
  onToggleSelectRowAction,
  onRowClickAction,
  onSendInvitationClickAction,
}: BusinessTableProps) {
  const allSelected =
    businesses.length > 0 && selectedIds.length === businesses.length;
  const someSelected =
    selectedIds.length > 0 && selectedIds.length < businesses.length;

  if (businesses.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed p-12 text-center bg-card">
        <div className="rounded-full bg-muted p-4 text-muted-foreground mb-3">
          <Building2 className="size-8" />
        </div>
        <h3 className="text-base font-semibold text-foreground">
          Không tìm thấy doanh nghiệp nào
        </h3>
        <p className="mt-1 text-sm text-muted-foreground max-w-sm">
          Thử thay đổi từ khóa tìm kiếm hoặc điều chỉnh bộ lọc theo Khu công
          nghiệp và trạng thái.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border bg-card shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="w-12 text-center">
                <input
                  type="checkbox"
                  aria-label="Chọn tất cả doanh nghiệp"
                  checked={allSelected}
                  ref={(input) => {
                    if (input) input.indeterminate = someSelected;
                  }}
                  onChange={onToggleSelectAllAction}
                  className="size-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                />
              </TableHead>
              <TableHead className="min-w-[260px]">Doanh nghiệp</TableHead>
              <TableHead className="min-w-[180px]">Khu công nghiệp</TableHead>
              <TableHead className="min-w-[220px]">Liên hệ</TableHead>
              <TableHead className="min-w-[150px]">
                Trạng thái tài khoản
              </TableHead>
              <TableHead className="text-right min-w-[160px]">
                Thao tác
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {businesses.map((business) => {
              const isSelected = selectedIds.includes(business.id);
              const isUninvited = business.invitationStatus === 'uninvited';
              const isPendingActivation =
                business.invitationStatus === 'invited' ||
                business.invitationStatus === 'expired';

              return (
                <TableRow
                  key={business.id}
                  data-state={isSelected ? 'selected' : undefined}
                  className="hover:bg-muted/40 transition-colors cursor-pointer group"
                  onClick={() => onRowClickAction(business)}
                >
                  <TableCell
                    className="text-center"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSelectRowAction(business.id);
                    }}
                  >
                    <input
                      type="checkbox"
                      aria-label={`Chọn doanh nghiệp ${business.name}`}
                      checked={isSelected}
                      onChange={() => onToggleSelectRowAction(business.id)}
                      className="size-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                    />
                  </TableCell>

                  <TableCell>
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-foreground group-hover:text-primary transition-colors">
                          {business.name}
                        </span>
                        {business.isFdi ? (
                          <span className="rounded bg-sky-500/10 px-1.5 py-0.2 text-[10px] font-bold text-sky-700 dark:text-sky-300">
                            FDI
                          </span>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
                        <span>MST: {business.taxCode}</span>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell>
                    <span className="text-sm font-medium text-foreground/90">
                      {business.zoneName}
                    </span>
                  </TableCell>

                  <TableCell>
                    <div className="space-y-0.5 text-xs">
                      {business.email ? (
                        <div className="flex items-center gap-1.5 text-foreground font-medium truncate max-w-[220px]">
                          <Mail className="size-3.5 shrink-0 text-primary" />
                          <span className="truncate">{business.email}</span>
                        </div>
                      ) : (
                        <span className="italic text-destructive">
                          Chưa cập nhật email
                        </span>
                      )}
                      {business.phone ? (
                        <p className="text-muted-foreground">
                          {business.phone}
                        </p>
                      ) : null}
                    </div>
                  </TableCell>

                  <TableCell>
                    <BusinessStatusBadge status={business.invitationStatus} />
                  </TableCell>

                  <TableCell
                    className="text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-end gap-1.5">
                      {isUninvited ? (
                        <Button
                          type="button"
                          size="sm"
                          className="h-8 gap-1.5 text-xs bg-primary hover:bg-primary/90 shadow-xs"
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
                          className="h-8 gap-1.5 text-xs border-amber-500/30 text-amber-700 dark:text-amber-300 hover:bg-amber-500/10"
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
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
