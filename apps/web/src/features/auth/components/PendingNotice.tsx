import Link from 'next/link';

import { Clock } from 'lucide-react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

type PendingNoticeProps = {
  email?: string;
};

export function PendingNotice({ email }: PendingNoticeProps) {
  return (
    <div className="space-y-4">
      <Alert>
        <Clock aria-hidden="true" className="size-4" />
        <AlertTitle>Đăng ký đã được ghi nhận</AlertTitle>
        <AlertDescription>
          {email ? `Tài khoản ${email}` : 'Tài khoản của bạn'} đang chờ quản trị
          viên phê duyệt. Bạn sẽ có thể đăng nhập sau khi tài khoản được kích
          hoạt.
        </AlertDescription>
      </Alert>
      <Button asChild className="w-full" variant="outline">
        <Link href="/dang-nhap">Quay lại đăng nhập</Link>
      </Button>
    </div>
  );
}
