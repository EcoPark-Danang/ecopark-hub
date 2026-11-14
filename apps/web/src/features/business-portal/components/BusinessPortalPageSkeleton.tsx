import { Skeleton } from '@/components/ui/skeleton';

export function BusinessPortalPageSkeleton() {
  return (
    <div className="space-y-6" data-testid="business-portal-page-skeleton">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-full max-w-2xl" />
        </div>
        <Skeleton className="h-6 w-24" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-6 rounded-xl border bg-card py-6 shadow-sm lg:col-span-2">
          <div className="space-y-2 px-6">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-64 max-w-full" />
          </div>
          <div className="grid gap-4 px-6 sm:grid-cols-2">
            <div className="space-y-2">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-4 w-32" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-3 w-36" />
              <Skeleton className="h-4 w-44 max-w-full" />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-6 rounded-xl border bg-card py-6 shadow-sm">
          <div className="space-y-2 px-6">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-4 w-28" />
          </div>
          <div className="space-y-4 px-6">
            <Skeleton className="h-6 w-24" />
            <Skeleton className="h-11 w-full" />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-6 rounded-xl border bg-card py-6 shadow-sm">
        <div className="space-y-2 px-6">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <div className="space-y-4 px-6">
          <Skeleton className="h-2 w-full rounded-full" />
          <div className="grid gap-2 md:grid-cols-3">
            {Array.from({ length: 9 }, (_, index) => (
              <div
                className="flex items-center gap-2 rounded-md border p-3"
                key={`step-${index}`}
              >
                <Skeleton className="size-4 rounded-full" />
                <Skeleton className="h-4 w-32 max-w-full" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-6 rounded-xl border bg-card py-6 shadow-sm">
        <div className="space-y-2 px-6">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-4 w-64 max-w-full" />
        </div>
        <div className="space-y-2 px-6">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
      </div>
    </div>
  );
}
