import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function AuthPageLoadingState() {
  return (
    <Card
      aria-busy="true"
      aria-label="Đang tải trang xác thực…"
      className="gap-0 overflow-hidden rounded-lg border-0 py-0 shadow-xl"
      role="status"
    >
      <span className="sr-only">Đang tải trang xác thực…</span>
      <div className="h-1.5 w-full bg-linear-to-r from-primary via-primary/60 to-secondary" />
      <div className="flex flex-col gap-6 p-6 sm:p-10">
        <div className="flex flex-col items-center text-center">
          <Skeleton className="mb-3 size-[52px] rounded-full" />
          <Skeleton className="h-8 w-48" />
          <Skeleton className="mt-2 h-4 w-64 max-w-full" />
        </div>
        <Skeleton className="h-11 w-full" />
        <div className="flex flex-col gap-4">
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
        <Skeleton className="mx-auto h-4 w-48" />
      </div>
    </Card>
  );
}
