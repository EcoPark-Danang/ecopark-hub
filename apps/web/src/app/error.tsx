'use client';

import { useEffect } from 'react';

import Link from 'next/link';

import { House, RotateCcw } from 'lucide-react';

import { ErrorState } from '@/components/shared/ErrorState';
import { Button } from '@/components/ui/button';

type AppErrorProps = { error: Error & { digest?: string }; reset: () => void };

export default function AppError({ error, reset }: AppErrorProps) {
  useEffect(() => console.error(error), [error]);

  return (
    <main className="flex min-h-svh items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <ErrorState
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button onClick={reset}>
                <RotateCcw aria-hidden="true" className="size-4" />
                Thử lại
              </Button>
              <Button asChild variant="outline">
                <Link href="/">
                  <House aria-hidden="true" className="size-4" />
                  Về trang chủ
                </Link>
              </Button>
            </div>
          }
          description="Hệ thống không thể hoàn tất yêu cầu. Vui lòng thử lại hoặc quay về trang chủ."
          title="Đã xảy ra lỗi"
        />
      </div>
    </main>
  );
}
