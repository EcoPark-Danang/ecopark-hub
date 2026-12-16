'use client';

import { useState } from 'react';

import { cn } from 'cn';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';

import { filterFilesByName } from '../formatting';
import { SAMPLE_MONITORING_FILES } from '../sample-data';
import type { MonitoringResultFile } from '../types';
import { MonitoringFileList } from './MonitoringFileList';
import { MonitoringFilePreview } from './MonitoringFilePreview';

type MonitoringResultsProps = {
  files?: readonly MonitoringResultFile[];
  onUpload?: () => void;
};

const NO_ORIGINAL_MESSAGE = 'File minh họa chưa có bản gốc trên hệ thống.';

function openOriginal(file: MonitoringResultFile) {
  if (!file.url) {
    toast.info(NO_ORIGINAL_MESSAGE);
    return;
  }

  window.open(file.url, '_blank', 'noopener,noreferrer');
}

function downloadFile(file: MonitoringResultFile) {
  if (!file.url) {
    toast.info(NO_ORIGINAL_MESSAGE);
    return;
  }

  const link = document.createElement('a');
  link.href = file.url;
  link.download = file.fileName;
  link.click();
}

export function MonitoringResults({
  files = SAMPLE_MONITORING_FILES,
  onUpload,
}: MonitoringResultsProps) {
  const [query, setQuery] = useState('');
  // The preview opens on the first file; closing it widens the list.
  const [selectedId, setSelectedId] = useState<string | null>(
    files[0]?.id ?? null,
  );

  const visibleFiles = filterFilesByName(files, query);
  const selectedFile = files.find((file) => file.id === selectedId) ?? null;

  function handleUpload() {
    if (onUpload) {
      onUpload();
      return;
    }

    toast.info('Chức năng tải file lên sẽ có khi kết nối API.');
  }

  return (
    <div className="overflow-clip rounded-xl border bg-card">
      <header className="flex flex-col gap-3 border-b px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">
            Báo cáo môi trường / Kết quả quan trắc
          </p>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Kết quả quan trắc
          </h1>
        </div>
        <Button
          className="self-start bg-[#006948] text-white hover:bg-[#006948]/90 sm:self-auto dark:bg-emerald-600 dark:hover:bg-emerald-600/90"
          onClick={handleUpload}
          type="button"
        >
          Tải file lên
        </Button>
      </header>

      <div
        className={cn(
          'grid',
          selectedFile && 'lg:grid-cols-[420px_minmax(0,1fr)]',
        )}
      >
        <MonitoringFileList
          className={cn(selectedFile && 'lg:min-h-[680px]')}
          files={visibleFiles}
          onQueryChange={setQuery}
          onSelect={setSelectedId}
          query={query}
          selectedId={selectedId}
        />
        {selectedFile ? (
          <MonitoringFilePreview
            file={selectedFile}
            onClose={() => setSelectedId(null)}
            onDownload={downloadFile}
            onOpenOriginal={openOriginal}
          />
        ) : null}
      </div>
    </div>
  );
}
