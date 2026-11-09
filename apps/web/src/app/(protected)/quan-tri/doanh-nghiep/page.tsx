import type { Metadata } from 'next';

import { BusinessManagement } from '@/features/businesses';
import { getCurrentUser } from '@/lib/auth/current-user';

export const metadata: Metadata = {
  title: 'Quản lý Doanh nghiệp',
  description: 'Danh sách và trạng thái kích hoạt tài khoản các doanh nghiệp',
};

export default async function BusinessManagementPage() {
  const currentUser = await getCurrentUser();
  return (
    <BusinessManagement
      role={
        currentUser.status === 'authenticated'
          ? currentUser.user.role
          : 'viewer'
      }
    />
  );
}
