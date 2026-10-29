import { ROLE_LABELS } from '@/types/role';

import type { UserRole, UserStatus } from './types';

export const MANAGED_USER_ROLES: readonly UserRole[] = [
  'admin',
  'officer',
  'viewer',
  'data_entry',
] as const;

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  admin: 'Toàn quyền quản trị hệ thống, tài khoản và cấu hình KCN.',
  officer: 'Giám sát, xử lý hồ sơ và theo dõi báo cáo môi trường các KCN.',
  data_entry: 'Nhập liệu danh sách doanh nghiệp và cập nhật thông số vận hành.',
  viewer: 'Tra cứu, xem số liệu thống kê và báo cáo tổng hợp.',
};

export const MANAGED_USER_ROLE_OPTIONS: ReadonlyArray<{
  readonly value: UserRole;
  readonly label: string;
  readonly description: string;
}> = MANAGED_USER_ROLES.map((role) => ({
  value: role,
  label: ROLE_LABELS[role],
  description: ROLE_DESCRIPTIONS[role],
}));

export type UserStatusConfigItem = {
  readonly value: UserStatus;
  readonly label: string;
  readonly filterLabel: string;
  readonly bgClass: string;
  readonly textClass: string;
  readonly borderClass: string;
};

export const USER_STATUS_CONFIG: Record<UserStatus, UserStatusConfigItem> = {
  invited: {
    value: 'invited',
    label: 'Chờ kích hoạt',
    filterLabel: 'Chờ kích hoạt',
    bgClass: 'bg-amber-500/10 dark:bg-amber-500/20',
    textClass: 'text-amber-700 dark:text-amber-300',
    borderClass: 'border-amber-500/20',
  },
  active: {
    value: 'active',
    label: 'Đang hoạt động',
    filterLabel: 'Đang hoạt động',
    bgClass: 'bg-emerald-500/10 dark:bg-emerald-500/20',
    textClass: 'text-emerald-700 dark:text-emerald-300',
    borderClass: 'border-emerald-500/20',
  },
  disabled: {
    value: 'disabled',
    label: 'Vô hiệu hóa',
    filterLabel: 'Vô hiệu hóa',
    bgClass: 'bg-red-500/10 dark:bg-red-500/20',
    textClass: 'text-red-700 dark:text-red-300',
    borderClass: 'border-red-500/20',
  },
};

export const USER_FILTER_STATUS_OPTIONS: ReadonlyArray<{
  readonly value: string;
  readonly label: string;
}> = [
  { value: 'all', label: 'Tất cả trạng thái' },
  ...Object.values(USER_STATUS_CONFIG).map((item) => ({
    value: item.value,
    label: item.filterLabel,
  })),
];

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  admin: ROLE_LABELS.admin,
  officer: ROLE_LABELS.officer,
  viewer: ROLE_LABELS.viewer,
  data_entry: ROLE_LABELS.data_entry,
};
