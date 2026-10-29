import type { Metadata } from 'next';

import { BusinessManagement } from '@/features/businesses';

export const metadata: Metadata = {
  title: 'Quản lý Doanh nghiệp',
  description: 'Danh sách và trạng thái kích hoạt tài khoản các doanh nghiệp',
};

export default function BusinessManagementPage() {
  return <BusinessManagement />;
}
