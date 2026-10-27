import { Building, CalendarClock, FilePlus } from 'lucide-react';

import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

export function PortalPlaceholder() {
  return (
    <div>
      <PageHeader
        actions={<Badge variant="secondary">Dữ liệu minh họa</Badge>}
        description="Theo dõi hồ sơ doanh nghiệp và tình trạng kỳ báo cáo môi trường."
        title="Doanh nghiệp"
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building aria-hidden="true" className="size-5" />
              Thông tin doanh nghiệp
            </CardTitle>
            <CardDescription>
              Hồ sơ đang được quản lý bởi ban quản lý khu công nghiệp.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground">
                  Tên doanh nghiệp
                </p>
                <p className="font-medium">Công ty TNHH Minh Phát</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Mã số thuế</p>
                <p className="font-medium">0401234567</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Khu công nghiệp</p>
                <p className="font-medium">Khu công nghiệp Hòa Khánh</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Trạng thái</p>
                <Badge variant="outline">Đang hoạt động</Badge>
              </div>
            </div>
            <Separator />
            <p className="text-sm text-muted-foreground">
              Thông tin liên hệ và người đại diện sẽ được hiển thị sau khi API
              hồ sơ doanh nghiệp hoàn thiện.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarClock aria-hidden="true" className="size-5" />
              Kỳ báo cáo hiện tại
            </CardTitle>
            <CardDescription>Quý IV/2026</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <p className="text-sm font-medium">Chưa nộp báo cáo</p>
              <p className="text-xs text-muted-foreground">
                Hạn nộp: 31/12/2026
              </p>
            </div>
            <Button className="w-full" disabled>
              <FilePlus aria-hidden="true" className="size-4" />
              Nộp báo cáo
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              Sắp ra mắt
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Hoạt động gần đây</CardTitle>
          <CardDescription>
            Lịch sử nộp và phê duyệt báo cáo sẽ xuất hiện tại đây.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <EmptyState
            description="Khi API báo cáo được triển khai, các lần nộp gần nhất sẽ hiển thị trong khu vực này."
            title="Chưa có hoạt động"
          />
        </CardContent>
      </Card>
    </div>
  );
}
