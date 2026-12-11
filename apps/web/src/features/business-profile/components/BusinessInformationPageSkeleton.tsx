import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function BusinessInformationPageSkeleton() {
  return (
    <div aria-label="Đang tải thông tin doanh nghiệp" className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-9 w-36" />
          <Skeleton className="h-9 w-32" />
        </div>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="flex gap-2">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-5 w-20" />
            </div>
            <Skeleton className="h-6 w-72 max-w-full" />
            <Skeleton className="h-4 w-48" />
          </div>
          <div className="space-y-2 sm:items-end">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-5 w-48" />
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-2">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton className="h-10 w-36" key={index} />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {Array.from({ length: 2 }, (_, index) => (
          <Card key={index}>
            <CardHeader className="space-y-2">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-4 w-64 max-w-full" />
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              {Array.from({ length: 4 }, (_, fieldIndex) => (
                <div className="space-y-2" key={fieldIndex}>
                  <Skeleton className="h-3.5 w-24" />
                  <Skeleton className="h-5 w-40" />
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
