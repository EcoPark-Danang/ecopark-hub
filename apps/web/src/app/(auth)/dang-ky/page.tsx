import type { Metadata } from 'next';
import Link from 'next/link';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from '@/components/ui/card';
import { RegisterTypeTabs } from '@/features/auth';

export const metadata: Metadata = {
  title: 'Đăng ký',
};

export default function RegisterPage() {
  return (
    <Card>
      <CardHeader>
        <h1 className="text-2xl font-semibold tracking-tight">
          Đăng ký tài khoản
        </h1>
        <CardDescription>
          Tài khoản mới cần được quản trị viên phê duyệt trước khi đăng nhập.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <RegisterTypeTabs />
        <p className="text-center text-sm text-muted-foreground">
          Đã có tài khoản?{' '}
          <Link
            className="font-medium text-primary underline-offset-4 hover:underline"
            href="/dang-nhap"
          >
            Đăng nhập
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
