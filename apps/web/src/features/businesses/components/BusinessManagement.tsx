'use client';

import { useMemo, useState } from 'react';

import Link from 'next/link';

import { Plus, RefreshCw, Send, X } from 'lucide-react';

import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

import {
  useBusinesses,
  useSendBulkInvitations,
  useSendInvitation,
} from '../hooks/useBusinesses';
import type { Business } from '../types';
import { BulkInvitationDialog } from './BulkInvitationDialog';
import { BusinessDrawer } from './BusinessDrawer';
import { BusinessFilters } from './BusinessFilters';
import { BusinessStatsCards } from './BusinessStatsCards';
import { BusinessTable } from './BusinessTable';
import { SendInvitationDialog } from './SendInvitationDialog';

export function BusinessManagement() {
  // Search & Filter state
  const [search, setSearch] = useState('');
  const [zoneId, setZoneId] = useState('all');
  const [status, setStatus] = useState('all');

  // Selection state for bulk operations
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // Dialog & Drawer state
  const [selectedBusinessForDrawer, setSelectedBusinessForDrawer] =
    useState<Business | null>(null);
  const [businessToInvite, setBusinessToInvite] = useState<Business | null>(
    null,
  );
  const [isBulkDialogOpen, setIsBulkDialogOpen] = useState(false);

  // Queries & Mutations
  const { data, isLoading, isError, refetch, isFetching } = useBusinesses({
    search: search || undefined,
    zoneId: zoneId !== 'all' ? Number(zoneId) : undefined,
    status: status !== 'all' ? status : undefined,
  });

  const sendInvitationMutation = useSendInvitation();
  const sendBulkMutation = useSendBulkInvitations();

  const businesses = useMemo(() => data?.items ?? [], [data?.items]);
  const stats = useMemo(
    () =>
      data?.stats ?? {
        total: 0,
        uninvited: 0,
        invited: 0,
        active: 0,
      },
    [data?.stats],
  );

  // Toggle selection
  const handleToggleSelectAll = () => {
    if (selectedIds.length === businesses.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(businesses.map((b) => b.id));
    }
  };

  const handleToggleSelectRow = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  // Confirm single invitation
  const handleConfirmSendInvitation = (business: Business) => {
    sendInvitationMutation.mutate(
      { business },
      {
        onSuccess: () => {
          setBusinessToInvite(null);
        },
      },
    );
  };

  // Confirm bulk invitations
  const handleConfirmBulkInvitations = (ids: number[]) => {
    sendBulkMutation.mutate(ids, {
      onSuccess: () => {
        setIsBulkDialogOpen(false);
        setSelectedIds([]);
      },
    });
  };

  const selectedBusinessesList = useMemo(
    () => businesses.filter((b) => selectedIds.includes(b.id)),
    [businesses, selectedIds],
  );

  return (
    <div className="space-y-6 pb-20">
      <PageHeader
        title="Quản lý Doanh nghiệp"
        description="Danh sách doanh nghiệp do nhân viên nhập liệu (data_entry) cập nhật và quản trị viên kích hoạt."
        actions={
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void refetch()}
              disabled={isFetching}
              className="gap-1.5"
            >
              <RefreshCw
                className={`size-3.5 ${isFetching ? 'animate-spin' : ''}`}
              />
              <span className="hidden sm:inline">Làm mới</span>
            </Button>
            <Button asChild size="sm" className="gap-1.5">
              <Link href="/quan-tri/doanh-nghiep/tao-moi">
                <Plus className="size-4" />
                <span>Thêm doanh nghiệp</span>
              </Link>
            </Button>
          </div>
        }
      />

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton
              key={`kpi-skeleton-${index}`}
              className="h-24 rounded-xl"
            />
          ))}
        </div>
      ) : (
        <BusinessStatsCards
          stats={stats}
          selectedStatus={status}
          onSelectStatusAction={(s) => setStatus(s)}
        />
      )}

      <BusinessFilters
        search={search}
        onSearchChangeAction={setSearch}
        zoneId={zoneId}
        onZoneIdChangeAction={setZoneId}
        status={status}
        onStatusChangeAction={setStatus}
        onResetAction={() => {
          setSearch('');
          setZoneId('all');
          setStatus('all');
        }}
      />

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton
              key={`row-skeleton-${index}`}
              className="h-16 w-full rounded-lg"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-8 text-center text-destructive">
          <p className="font-semibold">
            Không thể tải dữ liệu danh sách doanh nghiệp.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            className="mt-3"
          >
            Thử lại
          </Button>
        </div>
      ) : (
        <BusinessTable
          businesses={businesses}
          selectedIds={selectedIds}
          onToggleSelectAllAction={handleToggleSelectAll}
          onToggleSelectRowAction={handleToggleSelectRow}
          onRowClickAction={(business) =>
            setSelectedBusinessForDrawer(business)
          }
          onSendInvitationClickAction={(business) =>
            setBusinessToInvite(business)
          }
        />
      )}

      {selectedIds.length > 0 ? (
        <div className="fixed bottom-6 left-1/2 z-40 -translate-x-1/2 flex items-center gap-3 rounded-full border bg-background/95 px-5 py-2.5 shadow-2xl backdrop-blur-md animate-in fade-in-0 slide-in-from-bottom-4">
          <div className="flex items-center gap-2 text-sm font-medium">
            <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
              {selectedIds.length}
            </span>
            <span>doanh nghiệp đã chọn</span>
          </div>

          <div className="h-4 w-px bg-border" />

          <Button
            type="button"
            size="sm"
            onClick={() => setIsBulkDialogOpen(true)}
            className="gap-2 h-8 rounded-full"
          >
            <Send className="size-3.5" />
            <span>Gửi email kích hoạt</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setSelectedIds([])}
            className="size-7 rounded-full text-muted-foreground hover:text-foreground"
            aria-label="Bỏ chọn tất cả"
          >
            <X className="size-4" />
          </Button>
        </div>
      ) : null}

      <SendInvitationDialog
        business={businessToInvite}
        open={Boolean(businessToInvite)}
        onOpenChangeAction={(open) => {
          if (!open) setBusinessToInvite(null);
        }}
        onConfirmAction={handleConfirmSendInvitation}
        isPending={sendInvitationMutation.isPending}
      />

      <BulkInvitationDialog
        selectedBusinesses={selectedBusinessesList}
        open={isBulkDialogOpen}
        onOpenChangeAction={setIsBulkDialogOpen}
        onConfirmAction={handleConfirmBulkInvitations}
        isPending={sendBulkMutation.isPending}
      />

      <BusinessDrawer
        business={selectedBusinessForDrawer}
        open={Boolean(selectedBusinessForDrawer)}
        onOpenChangeAction={(open) => {
          if (!open) setSelectedBusinessForDrawer(null);
        }}
        onSendInvitationClickAction={(business) =>
          setBusinessToInvite(business)
        }
      />
    </div>
  );
}
