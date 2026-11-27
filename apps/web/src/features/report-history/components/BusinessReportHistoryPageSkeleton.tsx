import { Skeleton } from '@/components/ui/skeleton';

export function BusinessReportHistoryPageSkeleton() {
  return (
    <div className="space-y-6" data-testid="business-report-history-skeleton">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <Skeleton className="h-10 w-44" />
      </div>
      <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
        <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:justify-between">
          <Skeleton className="h-9 w-full max-w-2xl" />
          <Skeleton className="h-10 w-full lg:max-w-xs" />
        </div>
        <div className="space-y-3 p-4">
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton className="h-12 w-full" key={`history-row-${index}`} />
          ))}
        </div>
      </div>
    </div>
  );
}
