import { Skeleton } from '@/components/ui/skeleton';

export function ReportReviewSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Đang tải báo cáo thẩm định"
      className="report-form-shell report-review-shell -m-4 flex min-h-[calc(100svh-4rem)] flex-col sm:-m-6 lg:-m-8"
    >
      <div className="border-b border-slate-200 bg-white px-4 py-3.5 sm:px-6">
        <Skeleton className="h-4 w-64" />
        <Skeleton className="mt-3 h-7 w-96 max-w-full" />
        <Skeleton className="mt-4 h-4 w-3/4" />
      </div>
      <div className="flex gap-6 overflow-hidden border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
        {Array.from({ length: 6 }, (_, index) => (
          <div className="flex shrink-0 items-center gap-2.5" key={index}>
            <Skeleton className="size-6 rounded-full" />
            <Skeleton className="h-6 w-28" />
          </div>
        ))}
      </div>
      <div className="flex-1 p-4 sm:p-6">
        <div className="flex flex-col gap-6 rounded-md border border-slate-200 bg-white p-4 sm:p-7">
          <Skeleton className="h-7 w-2/3" />
          <Skeleton className="h-52 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    </div>
  );
}
