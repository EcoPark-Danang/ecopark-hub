'use client';

import { useMemo, useState } from 'react';

import Link from 'next/link';

import { Plus, RefreshCw, Send, X } from 'lucide-react';

import { PageHeader } from '@/components/shared/PageHeader';
import {
  DataTablePagination,
  useDataTablePagination,
} from '@/components/shared/data-table';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  canCreateBusiness,
  canDeleteBusiness,
  canUpdateBusiness,
} from '@/lib/auth/permissions';
import type { Role } from '@/types/role';

import {
  useBusinesses,
  useDeleteBusiness,
  useSendBulkInvitations,
  useSendInvitation,
  useUpdateBusiness,
} from '../hooks/useBusinesses';
import type { UpdateBusinessInput } from '../schemas';
import type { Business } from '../types';
import { BulkInvitationDialog } from './BulkInvitationDialog';
import { BusinessDrawer } from './BusinessDrawer';
import { BusinessFilters } from './BusinessFilters';
import { BusinessStatsCards } from './BusinessStatsCards';
import { BusinessTable } from './BusinessTable';
import { DeleteBusinessDialog } from './DeleteBusinessDialog';
import { EditBusinessDialog } from './EditBusinessDialog';
import { SendInvitationDialog } from './SendInvitationDialog';

type BusinessManagementProps = { role?: Role };

export function BusinessManagement({
  role = 'admin',
}: BusinessManagementProps) {
  // Search & Filter state
  const [search, setSearch] = useState('');
  const [zoneId, setZoneId] = useState('all');
  const [status, setStatus] = useState('all');

  // Pagination state
  const { page, limit, setPage, setLimit, resetPage } = useDataTablePagination({
    defaultLimit: 20,
  });

  // Selection state for bulk operations
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // Dialog & Drawer state
  const [selectedBusinessForDrawer, setSelectedBusinessForDrawer] =
    useState<Business | null>(null);
  const [businessToInvite, setBusinessToInvite] = useState<Business | null>(
    null,
  );
  const [businessToEdit, setBusinessToEdit] = useState<Business | null>(null);
  const [businessToDelete, setBusinessToDelete] = useState<Business | null>(
    null,
  );
  const [isBulkDialogOpen, setIsBulkDialogOpen] = useState(false);

  // Queries & Mutations
  const { data, isLoading, isError, refetch, isFetching } = useBusinesses({
    search: search || undefined,
    zoneId: zoneId !== 'all' ? Number(zoneId) : undefined,
    status: status !== 'all' ? status : undefined,
    page,
    limit,
  });

  const sendInvitationMutation = useSendInvitation();
  const sendBulkMutation = useSendBulkInvitations();
  const updateBusinessMutation = useUpdateBusiness();
  const deleteBusinessMutation = useDeleteBusiness();

  const businesses = useMemo(() => data?.items ?? [], [data?.items]);
  const stats = useMemo(
    () =>
      data?.stats ?? {
        total: 0,
        uninvited: 0,
        pending: 0,
        activated: 0,
        disabled: 0,
      },
    [data?.stats],
  );

  // Reset page when filters change
  const handleSearchChange = (value: string) => {
    setSearch(value);
    resetPage();
  };
  const handleZoneIdChange = (value: string) => {
    setZoneId(value);
    resetPage();
  };
  const handleStatusChange = (value: string) => {
    setStatus(value);
    resetPage();
  };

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
  const handleConfirmSendInvitation = (business: Business, email?: string) => {
    sendInvitationMutation.mutate(
      { business, ...(email === undefined ? {} : { email }) },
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

  const handleUpdateBusiness = (input: UpdateBusinessInput) => {
    if (!businessToEdit) return;
    updateBusinessMutation.mutate(
      { id: businessToEdit.id, input },
      { onSuccess: () => setBusinessToEdit(null) },
    );
  };

  const handleDeleteBusiness = (business: Business) => {
    deleteBusinessMutation.mutate(business.id, {
      onSuccess: () => {
        setBusinessToDelete(null);
        setSelectedBusinessForDrawer(null);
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
            {canCreateBusiness(role) ? (
              <Button asChild size="sm" className="gap-1.5">
                <Link href="/quan-tri/doanh-nghiep/tao-moi">
                  <Plus className="size-4" />
                  <span>Thêm doanh nghiệp</span>
                </Link>
              </Button>
            ) : null}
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
          onSelectStatusAction={(s) => handleStatusChange(s)}
        />
      )}

      <BusinessFilters
        search={search}
        onSearchChangeAction={handleSearchChange}
        zoneId={zoneId}
        onZoneIdChangeAction={handleZoneIdChange}
        status={status}
        onStatusChangeAction={handleStatusChange}
        onResetAction={() => {
          setSearch('');
          setZoneId('all');
          setStatus('all');
          resetPage();
        }}
      />

      <BusinessTable
        businesses={businesses}
        selectedIds={selectedIds}
        isLoading={isLoading}
        isFetching={isFetching}
        isError={isError}
        onRetryAction={() => void refetch()}
        onToggleSelectAllAction={handleToggleSelectAll}
        onToggleSelectRowAction={handleToggleSelectRow}
        onRowClickAction={(business) => setSelectedBusinessForDrawer(business)}
        onSendInvitationClickAction={(business) =>
          setBusinessToInvite(business)
        }
      />

      <DataTablePagination
        pagination={data?.pagination}
        onPageChange={setPage}
        onLimitChange={setLimit}
        isLoading={isFetching}
      />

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
        key={businessToInvite?.id ?? 'send-invitation-dialog'}
        business={businessToInvite}
        open={Boolean(businessToInvite)}
        onOpenChangeAction={(open) => {
          if (!open) {
            sendInvitationMutation.reset();
            setBusinessToInvite(null);
          }
        }}
        onConfirmAction={handleConfirmSendInvitation}
        isPending={sendInvitationMutation.isPending}
        submitError={sendInvitationMutation.error}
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
        canEdit={
          selectedBusinessForDrawer
            ? canUpdateBusiness(
                role,
                selectedBusinessForDrawer.invitationStatus,
              )
            : false
        }
        canDelete={
          selectedBusinessForDrawer
            ? canDeleteBusiness(
                role,
                selectedBusinessForDrawer.invitationStatus,
              )
            : false
        }
        onEditClickAction={(business) => {
          setSelectedBusinessForDrawer(null);
          updateBusinessMutation.reset();
          setBusinessToEdit(business);
        }}
        onDeleteClickAction={(business) => {
          setSelectedBusinessForDrawer(null);
          setBusinessToDelete(business);
        }}
      />

      <EditBusinessDialog
        key={businessToEdit?.id ?? 'edit-business-dialog'}
        business={businessToEdit}
        open={Boolean(businessToEdit)}
        onOpenChangeAction={(open) => {
          if (!open) {
            updateBusinessMutation.reset();
            setBusinessToEdit(null);
          }
        }}
        onSubmitAction={handleUpdateBusiness}
        isPending={updateBusinessMutation.isPending}
        submitError={updateBusinessMutation.error}
      />

      <DeleteBusinessDialog
        business={businessToDelete}
        open={Boolean(businessToDelete)}
        onOpenChangeAction={(open) => {
          if (!open) setBusinessToDelete(null);
        }}
        onConfirmAction={handleDeleteBusiness}
        isPending={deleteBusinessMutation.isPending}
      />
    </div>
  );
}
