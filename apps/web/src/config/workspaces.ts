import type { Route } from 'next';

import type { Permission } from '@/lib/auth/permissions';
import type { Role } from '@/types/role';

export type WorkspaceMode =
  'operations' | 'intake' | 'read-only' | 'review' | 'business';

export type WorkspaceAction = {
  label: string;
  href: Route;
  kind: 'primary' | 'secondary';
  permission?: Permission;
};

export type RoleWorkspace = {
  role: Role;
  title: string;
  description: string;
  mode: WorkspaceMode;
  primaryAction?: WorkspaceAction;
  secondaryActions: WorkspaceAction[];
};

const WORKSPACES: Record<Role, RoleWorkspace> = {
  admin: {
    role: 'admin',
    title: 'Tổng quan',
    description:
      'Tổng hợp tình hình doanh nghiệp và báo cáo môi trường trong khu công nghiệp.',
    mode: 'operations',
    secondaryActions: [],
  },
  data_entry: {
    role: 'data_entry',
    title: 'Nhập dữ liệu doanh nghiệp',
    description:
      'Số hóa hồ sơ doanh nghiệp và kiểm tra dữ liệu trước khi lưu vào Ecopark Hub.',
    mode: 'intake',
    primaryAction: {
      label: 'Tạo doanh nghiệp mới',
      href: '/quan-tri/doanh-nghiep/tao-moi',
      kind: 'primary',
      permission: 'catalog:view',
    },
    secondaryActions: [
      {
        label: 'Tra cứu trước khi tạo',
        href: '/quan-tri/doanh-nghiep',
        kind: 'secondary',
        permission: 'catalog:view',
      },
    ],
  },
  officer: {
    role: 'officer',
    title: 'Công việc cần xử lý',
    description:
      'Duyệt báo cáo và theo dõi các doanh nghiệp có dấu hiệu cần kiểm tra.',
    mode: 'review',
    primaryAction: {
      label: 'Duyệt báo cáo',
      href: '/bao-cao/duyet',
      kind: 'primary',
      permission: 'reports:review',
    },
    secondaryActions: [],
  },
  viewer: {
    role: 'viewer',
    title: 'Tổng quan số liệu',
    description:
      'Theo dõi chỉ số, lọc và tra cứu dữ liệu môi trường ở chế độ chỉ xem.',
    mode: 'read-only',
    secondaryActions: [],
  },
  business: {
    role: 'business',
    title: 'Tổng quan doanh nghiệp',
    description:
      'Theo dõi kỳ báo cáo hiện tại và hoàn tất hồ sơ môi trường của doanh nghiệp.',
    mode: 'business',
    primaryAction: {
      label: 'Tiếp tục báo cáo',
      href: '/doanh-nghiep/bao-cao/nop-bao-cao',
      kind: 'primary',
      permission: 'reports:submit',
    },
    secondaryActions: [],
  },
};

export function getRoleWorkspace(role: Role): RoleWorkspace {
  return WORKSPACES[role];
}
