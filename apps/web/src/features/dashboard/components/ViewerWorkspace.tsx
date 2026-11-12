'use client';

import { useState } from 'react';

import { Search } from 'lucide-react';

import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import { type WorkspaceKpi, WorkspaceKpiGrid } from './WorkspaceKpiGrid';
import { WorkspaceSection } from './WorkspaceSection';

const EMPTY_FILTER_VALUE = '__empty__';

export type ViewerWorkspaceProps = {
  metrics: WorkspaceKpi[];
  filters: string[];
  results: string[];
};

export function ViewerWorkspace({
  metrics,
  filters,
  results,
}: ViewerWorkspaceProps) {
  const [selectedFilters, setSelectedFilters] = useState<
    Record<string, string>
  >({});

  return (
    <div>
      <PageHeader
        actions={<Badge variant="secondary">Chỉ xem</Badge>}
        description="Theo dõi các chỉ số tổng hợp và tra cứu tình hình doanh nghiệp trong khu công nghiệp."
        title="Tổng quan số liệu"
      />

      <WorkspaceKpiGrid items={metrics} />

      <WorkspaceSection
        className="mt-6"
        description="Lọc và tìm kiếm dữ liệu theo phạm vi được cấp quyền."
        title="Tra cứu tổng hợp"
      >
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search
              aria-hidden="true"
              className="absolute left-3 top-2.5 size-4 text-muted-foreground"
            />
            <Input
              aria-label="Tìm kiếm doanh nghiệp"
              className="pl-9"
              placeholder="Tìm kiếm doanh nghiệp..."
              type="search"
            />
          </div>
          <div className="flex flex-wrap gap-2">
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
        </div>
      </WorkspaceSection>

      <WorkspaceSection
        className="mt-6"
        description="Kết quả chỉ hiển thị để xem, không có thao tác thay đổi dữ liệu."
        title="Kết quả tra cứu"
      >
        {results.length ? (
          <ul className="space-y-2 text-sm">
            {results.map((result) => (
              <li className="rounded-md border p-3" key={result}>
                {result}
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            description="Hãy nhập từ khóa hoặc chọn phạm vi để xem kết quả."
            title="Chưa có kết quả"
          />
        )}
      </WorkspaceSection>
    </div>
  );
}
