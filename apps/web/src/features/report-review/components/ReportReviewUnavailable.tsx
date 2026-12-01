import Link from 'next/link';

import { FileClock } from 'lucide-react';

import { Button } from '@/components/ui/button';

/** Shown instead of the review screen for a report that was not submitted. */
export function ReportReviewUnavailable({
  statusLabel,
}: {
  statusLabel: string;
}) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-6 py-16 text-center">
      <FileClock aria-hidden="true" className="size-8 text-slate-400" />
      <h1 className="text-base font-semibold text-slate-900">
        Báo cáo chưa được nộp
      </h1>
      <p className="text-sm leading-6 text-slate-500">
        Báo cáo đang ở trạng thái “{statusLabel}”. Chỉ có thể thẩm định báo cáo
        đã được doanh nghiệp nộp.
      </p>
      <Button asChild variant="outline">
        <Link href="/bao-cao/duyet">Quay lại danh sách duyệt</Link>
      </Button>
    </div>
  );
}
