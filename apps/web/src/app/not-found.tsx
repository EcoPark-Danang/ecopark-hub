import Link from 'next/link';

import { House } from 'lucide-react';

import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 p-4 text-center">
      <p className="text-7xl font-semibold tracking-tight text-primary">404</p>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">Không tìm thấy trang</h1>
        <p className="max-w-md text-sm text-muted-foreground">
          Đường dẫn không tồn tại hoặc bạn không có quyền truy cập.
        </p>
      </div>
      <Button asChild>
        <Link href="/">
          <House aria-hidden="true" className="size-4" />
          Về trang chủ
        </Link>
      </Button>
    </main>
  );
}
