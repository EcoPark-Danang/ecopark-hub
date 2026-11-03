'use client';

import { useMemo, useState } from 'react';

import { Mail, Plus, RefreshCw, Search, ShieldOff, Users } from 'lucide-react';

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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import {
  MANAGED_USER_ROLE_OPTIONS,
  USER_FILTER_STATUS_OPTIONS,
  USER_ROLE_LABELS,
  USER_STATUS_CONFIG,
} from '../constants';
import {
  useCreateUser,
  useDisableUser,
  useEnableUser,
  useResendUserInvitation,
  useUpdateUser,
  useUsers,
} from '../hooks/useUsers';
import type { UpdateUserInput } from '../schemas';
import type { ManagedUser } from '../types';
import { CreateUserDialog } from './CreateUserDialog';
import { DisableUserDialog } from './DisableUserDialog';
import { EditUserDialog } from './EditUserDialog';
import { EnableUserDialog } from './EnableUserDialog';
import { UserDrawer } from './UserDrawer';
import { UserInvitationDialog } from './UserInvitationDialog';

export function UserManagement() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [role, setRole] = useState('all');
  const [open, setOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [userToEdit, setUserToEdit] = useState<ManagedUser | null>(null);
  const [userToInvite, setUserToInvite] = useState<ManagedUser | null>(null);
  const [userToDisable, setUserToDisable] = useState<ManagedUser | null>(null);
  const [userToEnable, setUserToEnable] = useState<ManagedUser | null>(null);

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
  const update = useUpdateUser();
  const resend = useResendUserInvitation();
  const disable = useDisableUser();
  const enable = useEnableUser();

  const users = query.data?.items ?? [];
  const selectedUser = users.find((user) => user.id === selectedUserId) ?? null;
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
                className="border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 hover:text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300 dark:hover:bg-amber-950/50 dark:hover:text-amber-200"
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
                className="text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/40 dark:hover:text-red-300"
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
          startIcon={<Search />}
        />
        <Select value={role} onValueChange={handleRoleChange}>
          <SelectTrigger aria-label="Lọc theo vai trò">
            <SelectValue placeholder="Tất cả vai trò" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả vai trò</SelectItem>
            {MANAGED_USER_ROLE_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={handleStatusChange}>
          <SelectTrigger aria-label="Lọc theo trạng thái">
            <SelectValue placeholder="Tất cả trạng thái" />
          </SelectTrigger>
          <SelectContent>
            {USER_FILTER_STATUS_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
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
        onRowClick={(user) => setSelectedUserId(user.id)}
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
      <UserDrawer
        user={selectedUser}
        open={Boolean(selectedUser)}
        onOpenChangeAction={(isOpen) => {
          if (!isOpen) setSelectedUserId(null);
        }}
        onEditClickAction={(user) => {
          setSelectedUserId(null);
          setUserToEdit(user);
        }}
        onResendInvitationClickAction={(user) => {
          setSelectedUserId(null);
          setUserToInvite(user);
        }}
        onDisableClickAction={(user) => {
          setSelectedUserId(null);
          setUserToDisable(user);
        }}
        onEnableClickAction={(user) => {
          setSelectedUserId(null);
          setUserToEnable(user);
        }}
      />
      {userToEdit ? (
        <EditUserDialog
          key={userToEdit.id}
          user={userToEdit}
          open={true}
          onOpenChangeAction={(isOpen) => {
            if (!isOpen) setUserToEdit(null);
          }}
          onSubmitAction={(data: UpdateUserInput) => {
            update.mutate(
              { id: userToEdit.id, input: data },
              { onSuccess: () => setUserToEdit(null) },
            );
          }}
          isPending={update.isPending}
        />
      ) : null}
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
      <EnableUserDialog
        user={userToEnable}
        open={Boolean(userToEnable)}
        onOpenChangeAction={(isOpen) => {
          if (!isOpen) setUserToEnable(null);
        }}
        onConfirmAction={(user) => {
          enable.mutate(user.id, {
            onSuccess: () => setUserToEnable(null),
          });
        }}
        isPending={enable.isPending}
      />
    </div>
  );
}
