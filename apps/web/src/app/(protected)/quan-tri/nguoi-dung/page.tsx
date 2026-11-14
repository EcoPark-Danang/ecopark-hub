import { Suspense } from 'react';

import type { Metadata } from 'next';

import { UserManagementPageContent } from '@/features/users';
import { UserManagementPageContentSkeleton } from '@/features/users/components/UserManagementPageContentSkeleton';

export const metadata: Metadata = {
  title: 'Quản lý Người dùng',
  description: 'Quản trị tài khoản người dùng nội bộ.',
};

export default function UsersPage() {
  return (
    <Suspense fallback={<UserManagementPageContentSkeleton />}>
      <UserManagementPageContent />
    </Suspense>
  );
}
