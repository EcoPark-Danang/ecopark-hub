'use client';

import { cn } from 'cn';

import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

import { FILE_FORMAT_LABELS, describeFileListMeta } from '../formatting';
import type { MonitoringResultFile } from '../types';

type MonitoringFileListProps = {
  files: readonly MonitoringResultFile[];
  query: string;
  onQueryChange: (query: string) => void;
  selectedId: string | null;
  onSelect: (id: string) => void;
  className?: string;
};

export function MonitoringFileList({
  files,
  query,
  onQueryChange,
  selectedId,
  onSelect,
  className,
}: MonitoringFileListProps) {
  return (
    <aside
      aria-label="Danh sách file kết quả quan trắc"
      className={cn('flex min-w-0 flex-col bg-card', className)}
    >
      <div className="flex items-center gap-3 border-b border-border/60 p-4">
        <Input
          aria-label="Tìm theo tên file"
          className="h-[39px] flex-1 bg-card"
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Tìm theo tên file"
          type="search"
          value={query}
        />
        <p
          aria-live="polite"
          className="shrink-0 text-sm text-muted-foreground"
        >
          {files.length} file
        </p>
      </div>

      {files.length === 0 ? (
        <div className="space-y-1 px-4 py-10 text-center">
          <p className="text-sm font-medium text-foreground">
            Không tìm thấy file phù hợp
          </p>
          <p className="text-xs text-muted-foreground">
            Thử đổi từ khóa tìm kiếm.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border/60">
          {files.map((file) => {
            const isSelected = file.id === selectedId;

            return (
              <li key={file.id}>
                <button
                  aria-current={isSelected ? 'true' : undefined}
                  className={cn(
                    'flex w-full flex-col gap-1 px-4 py-3.5 text-left transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset',
                    isSelected ? 'bg-emerald-600/10' : 'hover:bg-muted/60',
                  )}
                  onClick={() => onSelect(file.id)}
                  type="button"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Badge
                      className="rounded border-border bg-card px-[7px] py-[3px] text-muted-foreground"
                      variant="outline"
                    >
                      {FILE_FORMAT_LABELS[file.format]}
                    </Badge>
                    <span className="truncate text-sm font-semibold text-foreground">
                      {file.fileName}
                    </span>
                  </span>
                  <span className="text-xs font-medium text-muted-foreground">
                    {describeFileListMeta(file)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
