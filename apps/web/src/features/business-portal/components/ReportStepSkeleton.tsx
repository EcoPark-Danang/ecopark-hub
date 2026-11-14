import { Skeleton } from '@/components/ui/skeleton';

export function ReportStepSkeleton() {
  return (
    <main className="report-form-shell min-h-screen overflow-x-hidden bg-[#f0f2f5] px-4 py-8 text-slate-800 antialiased sm:px-6 lg:px-8">
      <div className="mx-auto min-w-0 max-w-5xl space-y-6">
        <header className="rounded-lg border border-slate-100 bg-white p-6 shadow-sm">
          <Skeleton className="h-8 w-3/4 max-w-2xl" />
          <Skeleton className="mt-2 h-4 w-2/3 max-w-xl" />
        </header>

        <section className="min-w-0 space-y-8 rounded-lg border border-slate-100 bg-white p-4 shadow-sm sm:p-10">
          <div className="flex gap-3 overflow-hidden border-b border-slate-100 pb-4">
            {Array.from({ length: 9 }, (_, index) => (
              <div className="flex shrink-0 items-center gap-2" key={index}>
                <Skeleton className="size-8 rounded-full" />
                <Skeleton className="h-3 w-20" />
              </div>
            ))}
          </div>

          <Skeleton className="h-16 w-full rounded-md" />

          <div className="mx-auto max-w-3xl space-y-8">
            {Array.from({ length: 3 }, (_, sectionIndex) => (
              <div
                className="space-y-4 border-b border-slate-100 pb-6"
                key={sectionIndex}
              >
                <Skeleton className="h-4 w-56" />
                <div className="space-y-4">
                  <Skeleton className="h-10 w-full" />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                  <Skeleton className="h-10 w-full" />
                </div>
              </div>
            ))}
            <div className="flex justify-end gap-3">
              <Skeleton className="h-10 w-28" />
              <Skeleton className="h-10 w-36" />
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
