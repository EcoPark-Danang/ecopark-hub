'use client';

import Image from 'next/image';

import { Button } from '@/components/ui/button';

import { describeFilePreviewMeta } from '../formatting';
import type { MonitoringResultFile } from '../types';

type MonitoringFilePreviewProps = {
  file: MonitoringResultFile;
  onDownload: (file: MonitoringResultFile) => void;
  onOpenOriginal: (file: MonitoringResultFile) => void;
  onClose: () => void;
};

export function MonitoringFilePreview({
  file,
  onDownload,
  onOpenOriginal,
  onClose,
}: MonitoringFilePreviewProps) {
  return (
    <section
      aria-labelledby="monitoring-file-preview-title"
      className="flex min-w-0 flex-col gap-4 bg-background p-4 sm:p-6 lg:border-l"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h2
            className="truncate text-base font-semibold text-foreground"
            id="monitoring-file-preview-title"
          >
            {file.fileName}
          </h2>
          <p className="text-xs font-medium text-muted-foreground">
            {describeFilePreviewMeta(file)}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button
            className="bg-card shadow-none"
            onClick={() => onDownload(file)}
            type="button"
            variant="outline"
          >
            Tải xuống
          </Button>
          <Button
            className="bg-[#006948] px-3.5 text-white hover:bg-[#006948]/90 dark:bg-emerald-600 dark:hover:bg-emerald-600/90"
            onClick={() => onOpenOriginal(file)}
            type="button"
          >
            Mở file gốc
          </Button>
          <Button
            aria-label="Đóng xem trước"
            className="bg-card shadow-none"
            onClick={onClose}
            size="icon"
            type="button"
            variant="outline"
          >
            <Image
              alt=""
              height={18}
              src="/icons/close-preview.svg"
              unoptimized
              width={18}
            />
          </Button>
        </div>
      </div>

      <div className="flex min-h-[540px] flex-1 items-center justify-center rounded-lg border border-dashed bg-card px-8 py-12">
        <div className="max-w-md space-y-1.5 text-center">
          <p className="text-base font-semibold text-foreground">
            Xem trước nội dung
          </p>
          <p className="text-sm leading-[22.75px] text-muted-foreground">
            Khung này sẽ hiển thị file đã chọn. Giai đoạn hiện tại chỉ mở file
            gốc; sau này nội dung sẽ được đọc và hiển thị theo form phù hợp với
            từng loại quan trắc.
          </p>
        </div>
      </div>
    </section>
  );
}
