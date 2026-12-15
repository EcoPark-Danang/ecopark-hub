import { Skeleton } from '@/components/ui/skeleton';

export function BusinessPortalPageSkeleton() {
  return (
    <div className="space-y-6" data-testid="business-portal-page-skeleton">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-full max-w-2xl" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-6 w-24" />
        </div>
      </div>

      {/* Tier 1: Progress & Current report */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 rounded-xl border bg-card p-6 shadow-sm lg:col-span-2">
          <div className="space-y-2">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-64 max-w-full" />
          </div>
          <Skeleton className="h-2 w-full rounded-full" />
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }, (_, index) => (
              <div
                className="flex items-center gap-2 rounded-lg border p-2.5"
                key={`step-${index}`}
              >
                <Skeleton className="size-4 rounded-full" />
                <Skeleton className="h-3.5 w-28 max-w-full" />
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-between gap-4 rounded-xl border bg-card p-6 shadow-sm">
          <div className="space-y-2">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-4 w-28" />
          </div>
          <Skeleton className="h-24 w-full rounded-lg" />
          <div className="space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
        </div>
      </div>

      {/* Tier 2: KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            className="space-y-3 rounded-xl border bg-card p-5 shadow-sm"
            key={`kpi-${index}`}
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="size-4 rounded" />
            </div>
            <Skeleton className="h-7 w-24" />
            <Skeleton className="h-3.5 w-40 max-w-full" />
          </div>
        ))}
      </div>

      {/* Tier 3: Trend chart */}
      <div className="space-y-4 rounded-xl border bg-card p-6 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-5 w-52" />
            <Skeleton className="h-4 w-80 max-w-full" />
          </div>
          <Skeleton className="h-8 w-28" />
        </div>
        <Skeleton className="h-9 w-80 max-w-full" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>

      {/* Tier 4: Side-by-side analytics */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4 rounded-xl border bg-card p-6 shadow-sm">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="h-52 w-full rounded-lg" />
        </div>
        <div className="space-y-4 rounded-xl border bg-card p-6 shadow-sm">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-52 w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}
