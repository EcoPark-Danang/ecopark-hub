'use client';

import { useState } from 'react';

import { Mail, Plus, RefreshCw, ShieldOff } from 'lucide-react';

import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';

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
  const query = useUsers({ ...(search ? { search } : {}), status, role });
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
            >
              <RefreshCw className={query.isFetching ? 'animate-spin' : ''} />{' '}
              Làm mới
            </Button>
            <Button size="sm" onClick={() => setOpen(true)}>
              <Plus /> Mời người dùng
            </Button>
          </div>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['Tổng số', stats.total],
          ['Chờ kích hoạt', stats.invited],
          ['Đang hoạt động', stats.active],
          ['Vô hiệu hóa', stats.disabled],
        ].map(([label, value]) => (
          <div key={String(label)} className="rounded-xl border bg-card p-4">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-2 text-2xl font-semibold">{value}</p>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm theo họ tên, email, số điện thoại..."
          className="sm:max-w-md"
        />
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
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
          onChange={(e) => setStatus(e.target.value)}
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
      {query.isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-lg" />
          ))}
        </div>
      ) : query.isError ? (
        <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-8 text-center text-destructive">
          Không thể tải danh sách người dùng.
          <br />
          <Button
            className="mt-3"
            variant="outline"
            onClick={() => void query.refetch()}
          >
            Thử lại
          </Button>
        </div>
      ) : (
        <UserTable
          users={users}
          onResend={(user) => setUserToInvite(user)}
          onDisable={(user) => setUserToDisable(user)}
        />
      )}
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
function UserTable({
  users,
  onResend,
  onDisable,
}: {
  users: ManagedUser[];
  onResend: (user: ManagedUser) => void;
  onDisable: (user: ManagedUser) => void;
}) {
  if (!users.length)
    return (
      <div className="rounded-xl border border-dashed p-12 text-center">
        <Mail className="mx-auto size-8 text-muted-foreground" />
        <h3 className="mt-3 font-semibold">Không tìm thấy người dùng</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Thử thay đổi bộ lọc hoặc mời tài khoản mới.
        </p>
      </div>
    );
  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <table className="w-full text-sm">
        <thead className="bg-muted/50">
          <tr className="border-b">
            <th className="px-4 py-3 text-left">Người dùng</th>
            <th className="px-4 py-3 text-left">Vai trò</th>
            <th className="px-4 py-3 text-left">Trạng thái</th>
            <th className="px-4 py-3 text-left">Đăng nhập gần nhất</th>
            <th className="px-4 py-3 text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id} className="border-b last:border-0">
              <td className="px-4 py-3">
                <p className="font-medium">{user.fullName}</p>
                <p className="text-xs text-muted-foreground">
                  {user.email}
                  {user.phone ? ` · ${user.phone}` : ''}
                </p>
              </td>
              <td className="px-4 py-3">{USER_ROLE_LABELS[user.role]}</td>
              <td className="px-4 py-3">
                {(() => {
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
                })()}
              </td>
              <td className="px-4 py-3 text-muted-foreground">
                {user.lastLoginAt
                  ? new Date(user.lastLoginAt).toLocaleDateString('vi-VN')
                  : 'Chưa đăng nhập'}
              </td>
              <td className="px-4 py-3 text-right">
                <div className="flex justify-end gap-2">
                  {user.status === 'invited' ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onResend(user)}
                    >
                      <Mail /> Gửi lại
                    </Button>
                  ) : null}
                  {user.status !== 'disabled' && user.role !== 'admin' ? (
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`Vô hiệu hóa ${user.fullName}`}
                      onClick={() => onDisable(user)}
                    >
                      <ShieldOff />
                    </Button>
                  ) : null}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
