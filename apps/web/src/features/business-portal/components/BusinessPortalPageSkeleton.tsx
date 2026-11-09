import { Skeleton } from '@/components/ui/skeleton';

export function BusinessPortalPageSkeleton() {
  return (
    <div className="space-y-6" data-testid="business-portal-page-skeleton">
      <div className="space-y-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-full max-w-2xl" />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-48 w-full lg:col-span-2" />
        <Skeleton className="h-48 w-full" />
      </div>
      <Skeleton className="h-64 w-full" />
    </div>
  );
}
