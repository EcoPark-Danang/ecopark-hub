import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function ActivationLoadingState() {
  return (
    <Card
      aria-busy="true"
      aria-label="Đang tải thông tin kích hoạt…"
      className="gap-0 overflow-hidden rounded-lg border-0 py-0 shadow-xl"
      role="status"
    >
      <span className="sr-only">Đang tải thông tin kích hoạt…</span>
      <div className="h-1.5 w-full bg-linear-to-r from-primary via-primary/60 to-secondary" />
      <div className="flex flex-col gap-6 p-6 sm:p-10">
        <div className="flex flex-col items-center text-center">
          <Skeleton className="mb-3 size-[52px] rounded-full" />
          <Skeleton className="h-8 w-56" />
          <Skeleton className="mt-2 h-4 w-72 max-w-full" />
        </div>

        <div className="rounded-lg bg-surface-container-low p-4">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="mt-3 h-5 w-4/5" />
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-between">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-4 w-48" />
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
      </div>
    </Card>
  );
}
