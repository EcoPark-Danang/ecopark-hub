'use client';

import { useRouter } from 'next/navigation';

import { RotateCcw } from 'lucide-react';

import { BrandMark } from '@/components/layout/BrandMark';
import { ErrorState } from '@/components/shared/ErrorState';
import { Button } from '@/components/ui/button';

export function SessionUnavailable() {
  const router = useRouter();

  return (
    <main className="relative flex min-h-svh items-center justify-center overflow-hidden bg-background px-4 py-10 sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-40 left-1/2 size-[32rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute -bottom-48 -right-32 size-[28rem] rounded-full bg-brand-accent/10 blur-3xl" />
      </div>

      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center gap-8">
        <BrandMark size="large" />
        <ErrorState
          action={
            <Button
              className="min-w-32"
              onClick={() => router.refresh()}
              type="button"
            >
              <RotateCcw aria-hidden="true" className="size-4" />
              Thử lại
            </Button>
          }
          description="Máy chủ đang tạm thời không phản hồi. Vui lòng thử lại sau ít giây."
          title="Hệ thống đang bận"
        />
        <p className="text-center text-xs text-muted-foreground">
          Nếu tình trạng vẫn tiếp diễn, hãy thử tải lại trang sau ít phút.
        </p>
      </div>
    </main>
  );
}
