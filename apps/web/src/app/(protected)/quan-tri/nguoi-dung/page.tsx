import type { Metadata } from 'next';

import { UserManagement } from '@/features/users';

export const metadata: Metadata = {
  title: 'Quản lý Người dùng',
  description: 'Quản trị tài khoản người dùng nội bộ.',
};

export default function UsersPage() {
  return <UserManagement />;
}
