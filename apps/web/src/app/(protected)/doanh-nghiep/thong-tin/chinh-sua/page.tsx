import { Suspense } from 'react';

import type { Metadata, Route } from 'next';
import Link from 'next/link';

import { ArrowLeft } from 'lucide-react';

import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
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

export const metadata: Metadata = {
  title: 'Chỉnh sửa thông tin doanh nghiệp',
};

export default function EditBusinessInformationPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        actions={
          <Button asChild size="sm" variant="outline">
            <Link href={'/doanh-nghiep/thong-tin' as Route}>
              <ArrowLeft aria-hidden="true" className="size-4" />
              Quay lại
            </Link>
          </Button>
        }
        description="Cập nhật thông tin liên hệ, trạng thái hoạt động và chu kỳ báo cáo của doanh nghiệp."
        title="Chỉnh sửa thông tin doanh nghiệp"
      />
      <Card>
        <CardHeader>
          <CardTitle>Thông tin doanh nghiệp</CardTitle>
          <CardDescription>
            Mã số thuế và khu công nghiệp được khóa để bảo toàn dữ liệu nguồn.
            Bạn có thể chỉnh sửa các thông tin còn lại và lưu thay đổi tại đây.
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
