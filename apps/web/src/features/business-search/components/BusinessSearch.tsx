'use client';

import { useState } from 'react';

import { useDataTablePagination } from '@/components/shared/data-table';
import type { OffsetPaginationMeta } from '@/types/pagination';

import { DEFAULT_BUSINESS_SEARCH_FILTERS } from '../constants';
import {
  countByStatus,
  describeActiveFilters,
  filterBusinesses,
} from '../filtering';
import {
  SAMPLE_BUSINESSES,
  SAMPLE_INDUSTRIAL_AREA,
  SAMPLE_INDUSTRIES,
  SAMPLE_ZONES,
} from '../sample-data';
import type { BusinessSearchFilters, BusinessSearchResult } from '../types';
import { BusinessSearchFilterPanel } from './BusinessSearchFilterPanel';
import { BusinessSearchResults } from './BusinessSearchResults';

type BusinessSearchProps = {
  businesses?: readonly BusinessSearchResult[];
  zoneOptions?: readonly string[];
  industryOptions?: readonly string[];
  areaLabel?: string;
};

export function BusinessSearch({
  businesses = SAMPLE_BUSINESSES,
  zoneOptions = SAMPLE_ZONES,
  industryOptions = SAMPLE_INDUSTRIES,
  areaLabel = `${SAMPLE_INDUSTRIAL_AREA} · Dữ liệu minh họa`,
}: BusinessSearchProps) {
  // Sidebar edits stay in a draft until "Tìm kiếm" applies them.
  const [draftFilters, setDraftFilters] = useState<BusinessSearchFilters>(
    DEFAULT_BUSINESS_SEARCH_FILTERS,
  );
  const [appliedFilters, setAppliedFilters] = useState<BusinessSearchFilters>(
    DEFAULT_BUSINESS_SEARCH_FILTERS,
  );
  const [query, setQuery] = useState('');
  // Same defaults as the other list screens (20 rows, 10/20/50/100 options).
  const { page, limit, setPage, setLimit, resetPage } = useDataTablePagination({
    defaultLimit: 20,
  });

  const results = filterBusinesses(businesses, appliedFilters, query);
  const statusCounts = countByStatus(businesses, appliedFilters, query);
  const totalPages = Math.ceil(results.length / limit);
  const currentPage = Math.min(page, Math.max(1, totalPages));
  const pageItems = results.slice(
    (currentPage - 1) * limit,
    currentPage * limit,
  );
  const pagination: OffsetPaginationMeta = {
    type: 'offset',
    page: currentPage,
    limit,
    total: results.length,
    totalPages,
  };

  function applyFilters(next: BusinessSearchFilters) {
    setAppliedFilters(next);
    resetPage();
  }

  function resetFilters() {
    setDraftFilters(DEFAULT_BUSINESS_SEARCH_FILTERS);
    applyFilters(DEFAULT_BUSINESS_SEARCH_FILTERS);
  }

  return (
    <div className="overflow-clip rounded-xl border bg-card">
      <header className="flex flex-col gap-2 border-b px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">
            Báo cáo môi trường / Doanh nghiệp
          </p>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Tìm kiếm doanh nghiệp
          </h1>
        </div>
        <p className="text-sm text-muted-foreground">{areaLabel}</p>
      </header>

      <div className="grid lg:grid-cols-[312px_minmax(0,1fr)]">
        <BusinessSearchFilterPanel
          filters={draftFilters}
          industryOptions={industryOptions}
          onChange={setDraftFilters}
          onReset={resetFilters}
          onSubmit={() => applyFilters(draftFilters)}
          statusCounts={statusCounts}
          zoneOptions={zoneOptions}
        />
        <BusinessSearchResults
          activeFilters={describeActiveFilters(appliedFilters)}
          items={pageItems}
          onLimitChange={setLimit}
          onPageChange={setPage}
          onQueryChange={(next) => {
            setQuery(next);
            resetPage();
          }}
          pagination={pagination}
          query={query}
        />
      </div>
    </div>
  );
}
