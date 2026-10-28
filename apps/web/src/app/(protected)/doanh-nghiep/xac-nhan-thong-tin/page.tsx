import { Suspense } from 'react';

import type { Metadata } from 'next';

import { PageHeader } from '@/components/shared/PageHeader';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  BusinessOnboarding,
  BusinessOnboardingSkeleton,
} from '@/features/business-profile';

export const metadata: Metadata = { title: 'Xác nhận thông tin doanh nghiệp' };

export default function BusinessOnboardingPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        description="Kiểm tra dữ liệu Ecopark Hub đã chuẩn bị trước khi bắt đầu sử dụng hệ thống."
        title="Xác nhận thông tin doanh nghiệp"
      />
      <Card>
        <CardHeader>
          <CardTitle>Thông tin doanh nghiệp</CardTitle>
          <CardDescription>
            Mã số thuế và khu công nghiệp được khóa để bảo toàn dữ liệu nguồn.
            Các thông tin liên hệ có thể cập nhật ngay tại đây.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<BusinessOnboardingSkeleton />}>
            <BusinessOnboarding />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}
