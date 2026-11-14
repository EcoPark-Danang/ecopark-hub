import type { Metadata } from 'next';

import { CreateBusinessForm } from '@/features/businesses/components/CreateBusinessForm';

export const metadata: Metadata = {
  title: 'Thêm Doanh Nghiệp Mới',
  description: 'Nhập thông tin doanh nghiệp mới vào hệ thống Ecopark Hub',
};

export default function CreateBusinessPage() {
  return <CreateBusinessForm />;
}
