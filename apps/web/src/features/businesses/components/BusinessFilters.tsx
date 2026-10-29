'use client';

import { RotateCcw, Search } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { INDUSTRIAL_ZONES, type IndustrialZone } from '@/config/zones';

import { BUSINESS_FILTER_STATUS_OPTIONS } from '../constants';

type BusinessFiltersProps = {
  search: string;
  onSearchChangeAction: (value: string) => void;
  zoneId: string;
  onZoneIdChangeAction: (value: string) => void;
  status: string;
  onStatusChangeAction: (value: string) => void;
  zones?: readonly IndustrialZone[] | Array<{ id: number; name: string }>;
  onResetAction: () => void;
};

export function BusinessFilters({
  search,
  onSearchChangeAction,
  zoneId,
  onZoneIdChangeAction,
  status,
  onStatusChangeAction,
  zones = INDUSTRIAL_ZONES,
  onResetAction,
}: BusinessFiltersProps) {
  const isFiltered = Boolean(
    search || (zoneId && zoneId !== 'all') || (status && status !== 'all'),
  );

  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => onSearchChangeAction(e.target.value)}
            placeholder="Tìm theo tên DN, mã số thuế..."
            className="pl-9 h-9 text-sm"
          />
        </div>

        <div className="w-full sm:w-56">
          <select
            value={zoneId}
            onChange={(e) => onZoneIdChangeAction(e.target.value)}
            className="h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
            aria-label="Chọn Khu công nghiệp"
          >
            <option value="all">Tất cả Khu công nghiệp</option>
            {zones.map((zone) => (
              <option key={zone.id} value={String(zone.id)}>
                {zone.name}
              </option>
            ))}
          </select>
        </div>

        <div className="w-full sm:w-52">
          <select
            value={status}
            onChange={(e) => onStatusChangeAction(e.target.value)}
            className="h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
            aria-label="Chọn Trạng thái kích hoạt"
          >
            {BUSINESS_FILTER_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isFiltered ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onResetAction}
          className="gap-1.5 text-xs text-muted-foreground hover:text-foreground shrink-0"
        >
          <RotateCcw className="size-3.5" />
          Đặt lại bộ lọc
        </Button>
      ) : null}
    </div>
  );
}
