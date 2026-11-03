'use client';

import { RotateCcw, Search } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
        <div className="flex-1 max-w-sm">
          <Input
            value={search}
            onChange={(e) => onSearchChangeAction(e.target.value)}
            placeholder="Tìm theo tên DN, mã số thuế..."
            className="text-sm"
            startIcon={<Search />}
          />
        </div>

        <div className="w-full sm:w-56">
          <Select value={zoneId} onValueChange={onZoneIdChangeAction}>
            <SelectTrigger aria-label="Chọn Khu công nghiệp">
              <SelectValue placeholder="Tất cả Khu công nghiệp" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả Khu công nghiệp</SelectItem>
              {zones.map((zone) => (
                <SelectItem key={zone.id} value={String(zone.id)}>
                  {zone.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="w-full sm:w-52">
          <Select value={status} onValueChange={onStatusChangeAction}>
            <SelectTrigger aria-label="Chọn Trạng thái kích hoạt">
              <SelectValue placeholder="Tất cả trạng thái" />
            </SelectTrigger>
            <SelectContent>
              {BUSINESS_FILTER_STATUS_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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
