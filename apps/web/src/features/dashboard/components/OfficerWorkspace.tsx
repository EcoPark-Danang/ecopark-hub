'use client';

import type { ReactNode } from 'react';
import { useState } from 'react';

import type { Route } from 'next';
import Link from 'next/link';

import { AlertTriangle, ClipboardCheck, FileText, Search } from 'lucide-react';

import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import { WorkspaceKpiGrid } from './WorkspaceKpiGrid';
import { WorkspaceSection } from './WorkspaceSection';

const EMPTY_FILTER_VALUE = '__empty__';

export type OfficerWorkspaceProps = {
  createReport: { label: ReactNode; href: Route };
  queue: string[];
  overdue: string[];
  anomalies: { label: string; severity: 'Cao' | 'Trung bình' | 'Thấp' }[];
  filters: string[];
};

export function OfficerWorkspace({
  queue,
  overdue,
  anomalies,
  filters,
  createReport,
}: OfficerWorkspaceProps) {
  const [selectedFilters, setSelectedFilters] = useState<
    Record<string, string>
  >({});

  return (
    <div>
      <PageHeader
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">Cán bộ quản lý</Badge>
            <Button asChild size="sm" variant="outline">
              <Link href={createReport.href}>
                <FileText aria-hidden="true" className="size-4" />
                {createReport.label}
              </Link>
            </Button>
          </div>
        }
        description="Tập trung vào báo cáo cần duyệt và các tín hiệu bất thường cần kiểm tra."
        title="Công việc cần xử lý"
      />

      <WorkspaceKpiGrid
        items={[
          {
            label: 'Chờ duyệt',
            value: String(queue.length),
            status: 'Cần xử lý',
          },
          {
            label: 'Quá hạn',
            value: String(overdue.length),
            status: 'Ưu tiên',
          },
          {
            label: 'Tín hiệu bất thường',
            value: String(anomalies.length),
            status: 'Rà soát',
          },
        ]}
      />

      <WorkspaceSection
        className="mt-6"
        description="Ưu tiên các báo cáo đang chờ xử lý trong kỳ hiện tại."
        title="Chờ duyệt"
      >
        <div className="mb-4 flex flex-wrap gap-2">
          {filters.map((filter) => (
            <label className="flex items-center gap-2 text-sm" key={filter}>
              <span className="sr-only">Lọc theo {filter}</span>
              <Select
                onValueChange={(value) =>
                  setSelectedFilters((current) => ({
                    ...current,
                    [filter]: value === EMPTY_FILTER_VALUE ? '' : value,
                  }))
                }
                value={selectedFilters[filter] ?? ''}
              >
                <SelectTrigger aria-label={filter} className="h-10 w-auto">
                  <SelectValue placeholder={filter} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={EMPTY_FILTER_VALUE}>{filter}</SelectItem>
                  <SelectItem value="all">Tất cả</SelectItem>
                </SelectContent>
              </Select>
            </label>
          ))}
        </div>
        {queue.length ? (
          <div className="space-y-3">
            {queue.map((item) => (
              <div
                className="flex flex-col gap-3 rounded-md border p-3 sm:flex-row sm:items-center sm:justify-between"
                key={item}
              >
                <div className="flex items-center gap-2 text-sm">
                  <ClipboardCheck
                    aria-hidden="true"
                    className="size-4 text-primary"
                  />
                  <span>{item}</span>
                </div>
                <Button asChild size="sm">
                  <Link href="/bao-cao/duyet">
                    <Search aria-hidden="true" className="size-4" />
                    Duyệt báo cáo
                  </Link>
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            description="Không có báo cáo chờ duyệt."
            title="Hàng đợi đang trống"
          />
        )}
      </WorkspaceSection>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <WorkspaceSection
          description="Hồ sơ hoặc báo cáo đã vượt thời hạn xử lý."
          title="Quá hạn"
        >
          {overdue.length ? (
            <ul className="space-y-2 text-sm">
              {overdue.map((item) => (
                <li className="rounded-md border p-3" key={item}>
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              description="Không có hồ sơ quá hạn."
              title="Không có dữ liệu"
            />
          )}
        </WorkspaceSection>
        <WorkspaceSection
          description="Các chỉ dấu cần mở hồ sơ để kiểm tra nguyên nhân."
          title="Tín hiệu bất thường"
        >
          {anomalies.length ? (
            <ul className="space-y-2 text-sm">
              {anomalies.map((item) => (
                <li
                  className="flex items-start gap-2 rounded-md border p-3"
                  key={item.label}
                >
                  <AlertTriangle
                    aria-hidden="true"
                    className="mt-0.5 size-4 text-destructive"
                  />
                  <span className="flex-1">{item.label}</span>
                  <Badge
                    variant={
                      item.severity === 'Cao' ? 'destructive' : 'outline'
                    }
                  >
                    Mức độ: {item.severity}
                  </Badge>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              description="Chưa phát hiện chỉ dấu bất thường."
              title="Không có cảnh báo"
            />
          )}
        </WorkspaceSection>
      </div>
    </div>
  );
}
