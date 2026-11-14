import { Skeleton } from '@/components/ui/skeleton';

export function ProfilePageContentSkeleton() {
  return (
    <div aria-label="Đang tải hồ sơ" className="space-y-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-6 rounded-xl border bg-card py-6 shadow-sm">
          <div className="px-6">
            <Skeleton className="h-5 w-32" />
          </div>
          <div className="space-y-5 px-6">
            <div className="flex items-center gap-3">
              <Skeleton className="size-14 rounded-full" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-44 max-w-full" />
              </div>
            </div>
            <Skeleton className="h-px w-full" />
            <div className="space-y-4">
              {Array.from({ length: 4 }, (_, index) => (
                <div className="space-y-2" key={index}>
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-4 w-36 max-w-full" />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-4 lg:col-span-2">
          <div className="flex flex-col gap-6 rounded-xl border bg-card py-6 shadow-sm">
            <div className="space-y-2 px-6">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-64 max-w-full" />
            </div>
            <div className="space-y-4 px-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-10 w-full" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-10 w-full" />
                </div>
              </div>
              <div className="grid gap-1 text-sm sm:grid-cols-2">
                <Skeleton className="h-3 w-12" />
                <Skeleton className="h-4 w-44 max-w-full" />
              </div>
              <Skeleton className="h-10 w-28" />
            </div>
          </div>

          <div className="flex flex-col gap-6 rounded-xl border bg-card py-6 shadow-sm">
            <div className="space-y-2 px-6">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-4 w-72 max-w-full" />
            </div>
            <div className="space-y-4 px-6">
              <div className="space-y-2">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-10 w-full" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-10 w-full" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-10 w-full" />
                </div>
              </div>
              <Skeleton className="h-10 w-32" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
