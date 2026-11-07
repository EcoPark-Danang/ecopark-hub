import { Skeleton } from '@/components/ui/skeleton';

const SIDEBAR_SECTIONS = [2, 4, 3, 3, 2, 1] as const;

export default function ProtectedLoading() {
  return (
    <div className="min-h-svh bg-background">
      <aside
        aria-label="Đang tải thanh điều hướng"
        className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r bg-card/95 lg:flex"
      >
        <div className="flex h-16 items-center border-b px-4">
          <Skeleton className="h-8 w-36" />
        </div>
        <div className="space-y-3 p-3">
          {SIDEBAR_SECTIONS.map((itemCount, index) => (
            <div
              className="space-y-2"
              data-testid="sidebar-loading-section"
              key={index}
            >
              <Skeleton className="h-4 w-24" />
              {Array.from({ length: itemCount }, (_, itemIndex) => (
                <Skeleton
                  className="h-10 w-full rounded-lg"
                  key={`${index}-${itemIndex}`}
                />
              ))}
            </div>
          ))}
        </div>
      </aside>

      <div
        className="flex min-h-svh flex-col lg:pl-64"
        data-testid="protected-loading-content"
      >
        <header
          className="flex h-16 items-center justify-between border-b bg-background/95 px-4 sm:px-6 lg:px-8"
          data-testid="protected-loading-header"
        >
          <Skeleton className="h-5 w-32" />
          <Skeleton className="size-9 rounded-full" />
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          <div className="space-y-6">
            <div className="space-y-2">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-4 w-80 max-w-full" />
            </div>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {['a', 'b', 'c', 'd'].map((key) => (
                <Skeleton className="h-32 w-full" key={key} />
              ))}
            </div>
            <div className="grid gap-4 lg:grid-cols-3">
              <Skeleton className="h-80 w-full lg:col-span-2" />
              <Skeleton className="h-80 w-full" />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
