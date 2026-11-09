import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  type LucideIcon,
  Mail,
  MailQuestion,
  MinusCircle,
  UserCheck,
} from 'lucide-react';

import { INVITATION_EXPIRY_HOURS } from '@/config/invitation';

import type {
  BusinessInvitationStatus,
  BusinessOperatingStatus,
  BusinessStats,
} from './types';

export const BUSINESS_FIELD_LIMITS = {
  nameMinLength: 2,
  phoneMinLength: 8,
  addressMinLength: 3,
} as const;

export const BUSINESS_BULK_INVITATION_LIMITS = {
  minCount: 1,
  maxCount: 100,
} as const;

export const BUSINESS_OPERATING_STATUSES: ReadonlyArray<{
  readonly value: BusinessOperatingStatus;
  readonly label: string;
  readonly description: string;
}> = [
  {
    value: 'active',
    label: 'Đang hoạt động',
    description: 'Cơ sở sản xuất đang hoạt động bình thường',
  },
  {
    value: 'temporarily_closed',
    label: 'Tạm dừng hoạt động',
    description: 'Tạm ngừng sản xuất hoặc bảo trì dài hạn',
  },
  {
    value: 'closed',
    label: 'Đã đóng cửa',
    description: 'Đã ngừng hoạt động sản xuất tại KCN',
  },
] as const;

export const REPORT_CYCLE_OPTIONS: ReadonlyArray<{
  readonly id: number;
  readonly name: string;
  readonly description: string;
}> = [
  { id: 1, name: 'Hàng tháng', description: '1 tháng/kỳ (12 kỳ/năm)' },
  { id: 2, name: 'Hàng quý (Mặc định)', description: '3 tháng/kỳ (4 kỳ/năm)' },
  { id: 3, name: '4 tháng/lần', description: '4 tháng/kỳ (3 kỳ/năm)' },
  { id: 4, name: '6 tháng/lần', description: 'Bán niên (2 kỳ/năm)' },
  { id: 5, name: 'Hàng năm', description: '1 năm/kỳ (1 kỳ/năm)' },
] as const;

export type BusinessStatusConfigItem = {
  readonly value: BusinessInvitationStatus;
  readonly label: string;
  readonly filterLabel: string;
  readonly icon: LucideIcon;
  readonly bgClass: string;
  readonly textClass: string;
  readonly borderClass: string;
  readonly dotClass: string;
  readonly description: string;
};

export const BUSINESS_INVITATION_STATUS_CONFIG: Record<
  BusinessInvitationStatus,
  BusinessStatusConfigItem
> = {
  uninvited: {
    value: 'uninvited',
    label: 'Chưa kích hoạt',
    filterLabel: 'Chưa kích hoạt (Chưa mời)',
    icon: Mail,
    bgClass: 'bg-amber-500/10 dark:bg-amber-500/20',
    textClass: 'text-amber-700 dark:text-amber-300',
    borderClass: 'border-amber-500/20',
    dotClass: 'bg-amber-500',
    description: 'Chưa gửi thư kích hoạt tài khoản',
  },
  invited: {
    value: 'invited',
    label: 'Đã gửi lời mời',
    filterLabel: 'Đã gửi lời mời (Chờ kích hoạt)',
    icon: Clock,
    bgClass: 'bg-blue-500/10 dark:bg-blue-500/20',
    textClass: 'text-blue-700 dark:text-blue-300',
    borderClass: 'border-blue-500/20',
    dotClass: 'bg-blue-500 animate-pulse',
    description: `Đã gửi thư kích hoạt trong vòng ${INVITATION_EXPIRY_HOURS} giờ`,
  },
  expired: {
    value: 'expired',
    label: 'Hết hạn link',
    filterLabel: 'Hết hạn liên kết',
    icon: AlertCircle,
    bgClass: 'bg-orange-500/10 dark:bg-orange-500/20',
    textClass: 'text-orange-700 dark:text-orange-300',
    borderClass: 'border-orange-500/20',
    dotClass: 'bg-orange-500',
    description: `Liên kết kích hoạt đã quá ${INVITATION_EXPIRY_HOURS} giờ`,
  },
  active: {
    value: 'active',
    label: 'Đã kích hoạt',
    filterLabel: 'Đã kích hoạt',
    icon: UserCheck,
    bgClass: 'bg-emerald-500/10 dark:bg-emerald-500/20',
    textClass: 'text-emerald-700 dark:text-emerald-300',
    borderClass: 'border-emerald-500/20',
    dotClass: 'bg-emerald-500',
    description: 'Tài khoản portal đang hoạt động',
  },
  onboarded: {
    value: 'onboarded',
    label: 'Đã xác nhận TT',
    filterLabel: 'Đã xác nhận thông tin',
    icon: CheckCircle2,
    bgClass: 'bg-green-600/10 dark:bg-green-600/20',
    textClass: 'text-green-800 dark:text-green-300',
    borderClass: 'border-green-600/20',
    dotClass: 'bg-green-600',
    description: 'Đã hoàn tất xác nhận thông tin ban đầu',
  },
  disabled: {
    value: 'disabled',
    label: 'Vô hiệu hóa',
    filterLabel: 'Vô hiệu hóa',
    icon: MinusCircle,
    bgClass: 'bg-red-500/10 dark:bg-red-500/20',
    textClass: 'text-red-700 dark:text-red-300',
    borderClass: 'border-red-500/20',
    dotClass: 'bg-red-500',
    description: 'Tài khoản đã bị tạm dừng hoặc khóa',
  },
};

export const BUSINESS_FILTER_STATUS_OPTIONS: ReadonlyArray<{
  readonly value: string;
  readonly label: string;
}> = [
  { value: 'all', label: 'Tất cả trạng thái' },
  { value: 'uninvited', label: 'Chưa kích hoạt (Chưa mời)' },
  { value: 'pending', label: 'Đang chờ kích hoạt' },
  { value: 'invited', label: 'Đã gửi lời mời (còn hạn)' },
  { value: 'expired', label: 'Hết hạn liên kết' },
  { value: 'activated', label: 'Đã kích hoạt' },
  { value: 'active', label: 'Đã kích hoạt (chưa xác nhận)' },
  { value: 'onboarded', label: 'Đã xác nhận thông tin' },
  { value: 'disabled', label: 'Vô hiệu hóa' },
];

export const BUSINESS_KPI_CARD_CONFIGS = [
  {
    key: 'total' as const,
    label: 'Tổng số doanh nghiệp',
    hint: 'Được nhập vào hệ thống',
    icon: Building2,
    statusKey: 'all',
    iconBg: 'bg-primary/10 text-primary',
    getValue: (stats: BusinessStats) => stats.total,
  },
  {
    key: 'uninvited' as const,
    label: 'Chưa kích hoạt (Inactive)',
    hint: 'Cần gửi email kích hoạt',
    icon: MailQuestion,
    statusKey: 'uninvited',
    iconBg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    getValue: (stats: BusinessStats) => stats.uninvited,
  },
  {
    key: 'pending' as const,
    label: 'Đang chờ kích hoạt',
    hint: `Đã gửi link mời trong ${INVITATION_EXPIRY_HOURS}h`,
    icon: Clock,
    statusKey: 'pending',
    iconBg: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
    getValue: (stats: BusinessStats) => stats.pending,
  },
  {
    key: 'activated' as const,
    label: 'Đã kích hoạt / Xác nhận',
    hint: 'Đang hoạt động portal',
    icon: CheckCircle2,
    statusKey: 'activated',
    iconBg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    getValue: (stats: BusinessStats) => stats.activated,
  },
] as const;
