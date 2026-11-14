import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export function BusinessManagementPageContentSkeleton() {
  return (
    <div
      className="space-y-6 pb-20"
      data-testid="business-management-page-skeleton"
    >
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-full max-w-2xl" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-20" />
          <Skeleton className="h-9 w-36" />
        </div>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            className="flex flex-col gap-6 rounded-xl border bg-card p-4 shadow-sm sm:p-5"
            key={`kpi-skeleton-${index}`}
          >
            <div className="flex items-start justify-between">
              <Skeleton className="h-4 w-36 max-w-[70%]" />
              <Skeleton className="size-8 rounded-lg" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-8 w-20" />
              <Skeleton className="h-3 w-40 max-w-full" />
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <Skeleton className="h-10 w-full sm:max-w-sm" />
          <Skeleton className="h-10 w-full sm:w-56" />
          <Skeleton className="h-10 w-full sm:w-52" />
        </div>
        <Skeleton className="h-8 w-28 self-end sm:self-auto" />
      </div>

      <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="w-12 text-center">
                  <Skeleton className="mx-auto size-4 rounded" />
                </TableHead>
                {['business', 'zone', 'contact', 'status', 'actions'].map(
                  (column) => (
                    <TableHead key={column}>
                      <Skeleton className="h-4 w-24" />
                    </TableHead>
                  ),
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 5 }, (_, rowIndex) => (
                <TableRow key={`row-${rowIndex}`}>
                  <TableCell className="w-12 text-center">
                    <Skeleton className="mx-auto size-4 rounded" />
                  </TableCell>
                  {Array.from({ length: 5 }, (_, cellIndex) => (
                    <TableCell key={`cell-${rowIndex}-${cellIndex}`}>
                      <Skeleton className="h-5 w-full max-w-[80%]" />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      <div className="flex flex-col items-center justify-between gap-4 py-3 sm:flex-row">
        <Skeleton className="h-5 w-36" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="size-8" />
          <Skeleton className="size-8" />
          <Skeleton className="size-8" />
        </div>
      </div>
    </div>
  );
}
