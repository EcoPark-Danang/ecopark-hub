'use client';

import { useMemo, useState } from 'react';

import { Mail, Plus, RefreshCw, ShieldOff, Users } from 'lucide-react';

import { PageHeader } from '@/components/shared/PageHeader';
import {
  DataTable,
  DataTablePagination,
  useDataTablePagination,
} from '@/components/shared/data-table';
import type { DataTableColumn } from '@/components/shared/data-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import {
  MANAGED_USER_ROLE_OPTIONS,
  USER_FILTER_STATUS_OPTIONS,
  USER_ROLE_LABELS,
  USER_STATUS_CONFIG,
} from '../constants';
import {
  useCreateUser,
  useDisableUser,
  useResendUserInvitation,
  useUsers,
} from '../hooks/useUsers';
import type { ManagedUser } from '../types';
import { CreateUserDialog } from './CreateUserDialog';
import { DisableUserDialog } from './DisableUserDialog';
import { UserInvitationDialog } from './UserInvitationDialog';

export function UserManagement() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [role, setRole] = useState('all');
  const [open, setOpen] = useState(false);
  const [userToInvite, setUserToInvite] = useState<ManagedUser | null>(null);
  const [userToDisable, setUserToDisable] = useState<ManagedUser | null>(null);

  const { page, limit, setPage, setLimit, resetPage } = useDataTablePagination({
    defaultLimit: 20,
  });

  const query = useUsers({
    ...(search ? { search } : {}),
    status,
    role,
    page,
    limit,
  });
  const create = useCreateUser();
  const resend = useResendUserInvitation();
  const disable = useDisableUser();

  const users = query.data?.items ?? [];
  const stats = query.data?.stats ?? {
    total: 0,
    invited: 0,
    active: 0,
    disabled: 0,
  };

  // Reset page when filters change
  const handleSearchChange = (value: string) => {
    setSearch(value);
    resetPage();
  };
  const handleStatusChange = (value: string) => {
    setStatus(value);
    resetPage();
  };
  const handleRoleChange = (value: string) => {
    setRole(value);
    resetPage();
  };

  const userColumns = useMemo<DataTableColumn<ManagedUser>[]>(
    () => [
      {
        id: 'user',
        header: 'Người dùng',
        cell: (user) => (
          <div>
            <p className="font-medium text-foreground">{user.fullName}</p>
            <p className="text-xs text-muted-foreground">
              {user.email}
              {user.phone ? ` · ${user.phone}` : ''}
            </p>
          </div>
        ),
        width: 'min-w-[220px]',
      },
      {
        id: 'role',
        header: 'Vai trò',
        cell: (user) => (
          <span className="text-sm text-foreground/90">
            {USER_ROLE_LABELS[user.role]}
          </span>
        ),
        width: 'min-w-[120px]',
      },
      {
        id: 'status',
        header: 'Trạng thái',
        cell: (user) => {
          const statusConfig = USER_STATUS_CONFIG[user.status];
          const label =
            user.status === 'invited' && user.invitationExpired
              ? 'Lời mời hết hạn'
              : statusConfig.label;
          return (
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusConfig.bgClass} ${statusConfig.textClass} ${statusConfig.borderClass}`}
            >
              {label}
            </span>
          );
        },
        width: 'min-w-[140px]',
      },
      {
        id: 'lastLogin',
        header: 'Đăng nhập gần nhất',
        cell: (user) => (
          <span className="text-sm text-muted-foreground">
            {user.lastLoginAt
              ? new Date(user.lastLoginAt).toLocaleDateString('vi-VN')
              : 'Chưa đăng nhập'}
          </span>
        ),
        width: 'min-w-[160px]',
      },
      {
        id: 'actions',
        header: 'Thao tác',
        align: 'right',
        cell: (user) => (
          <div className="flex justify-end gap-2">
            {user.status === 'invited' ? (
              <Button
                size="sm"
                variant="outline"
                onClick={(e) => {
                  e.stopPropagation();
                  setUserToInvite(user);
                }}
              >
                <Mail className="size-3.5" />
                <span>Gửi lại</span>
              </Button>
            ) : null}
            {user.status !== 'disabled' && user.role !== 'admin' ? (
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={`Vô hiệu hóa ${user.fullName}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setUserToDisable(user);
                }}
              >
                <ShieldOff className="size-4" />
              </Button>
            ) : null}
          </div>
        ),
        width: 'min-w-[140px]',
      },
    ],
    [],
  );

  return (
    <div className="space-y-6 pb-20">
      <PageHeader
        title="Quản lý Người dùng"
        description="Mời, theo dõi và kiểm soát tài khoản cán bộ trong Ecopark Hub."
        actions={
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void query.refetch()}
              disabled={query.isFetching}
              className="gap-1.5"
            >
              <RefreshCw
                className={`size-3.5 ${query.isFetching ? 'animate-spin' : ''}`}
              />
              <span className="hidden sm:inline">Làm mới</span>
            </Button>
            <Button size="sm" onClick={() => setOpen(true)} className="gap-1.5">
              <Plus className="size-4" />
              <span>Mời người dùng</span>
            </Button>
          </div>
        }
      />

      {/* Stats cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {(
          [
            ['Tổng số', stats.total],
            ['Chờ kích hoạt', stats.invited],
            ['Đang hoạt động', stats.active],
            ['Vô hiệu hóa', stats.disabled],
          ] as const
        ).map(([label, value]) => (
          <div key={label} className="rounded-xl border bg-card p-4">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-2 text-2xl font-semibold">{value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row">
        <Input
          value={search}
          onChange={(e) => handleSearchChange(e.target.value)}
          placeholder="Tìm theo họ tên, email, số điện thoại..."
          className="sm:max-w-md"
        />
        <select
          value={role}
          onChange={(e) => handleRoleChange(e.target.value)}
          className="h-9 rounded-md border bg-background px-3 text-sm"
          aria-label="Lọc theo vai trò"
        >
          <option value="all">Tất cả vai trò</option>
          {MANAGED_USER_ROLE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => handleStatusChange(e.target.value)}
          className="h-9 rounded-md border bg-background px-3 text-sm"
          aria-label="Lọc theo trạng thái"
        >
          {USER_FILTER_STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Data table */}
      <DataTable<ManagedUser>
        data={users}
        columns={userColumns}
        getRowId={(user) => user.id}
        isLoading={query.isLoading}
        isFetching={query.isFetching}
        isError={query.isError}
        errorMessage="Không thể tải danh sách người dùng."
        onRetry={() => void query.refetch()}
        emptyTitle="Không tìm thấy người dùng"
        emptyDescription="Thử thay đổi bộ lọc hoặc mời tài khoản mới."
        emptyIcon={Users}
        skeletonRowCount={5}
      />

      <DataTablePagination
        pagination={query.data?.pagination}
        onPageChange={setPage}
        onLimitChange={setLimit}
        isLoading={query.isFetching}
      />

      <CreateUserDialog
        open={open}
        onOpenChangeAction={setOpen}
        onSubmitAction={(data) => {
          create.mutate(data, {
            onSuccess: () => setOpen(false),
          });
        }}
        isPending={create.isPending}
      />
      <UserInvitationDialog
        user={userToInvite}
        open={Boolean(userToInvite)}
        onOpenChangeAction={(isOpen) => {
          if (!isOpen) setUserToInvite(null);
        }}
        onConfirmAction={(user) => {
          resend.mutate(user.id, {
            onSuccess: () => setUserToInvite(null),
          });
        }}
        isPending={resend.isPending}
      />
      <DisableUserDialog
        user={userToDisable}
        open={Boolean(userToDisable)}
        onOpenChangeAction={(isOpen) => {
          if (!isOpen) setUserToDisable(null);
        }}
        onConfirmAction={(user) => {
          disable.mutate(user.id, {
            onSuccess: () => setUserToDisable(null),
          });
        }}
        isPending={disable.isPending}
      />
    </div>
  );
}
