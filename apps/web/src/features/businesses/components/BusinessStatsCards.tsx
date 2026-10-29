'use client';

import { Check } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

import { BUSINESS_KPI_CARD_CONFIGS } from '../constants';
import type { BusinessStats } from '../types';

type BusinessStatsCardsProps = {
  stats: BusinessStats;
  selectedStatus?: string;
  onSelectStatusAction?: (status: string) => void;
};

export function BusinessStatsCards({
  stats,
  selectedStatus = 'all',
  onSelectStatusAction,
}: BusinessStatsCardsProps) {
  return (
    <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
      {BUSINESS_KPI_CARD_CONFIGS.map((card) => {
        const Icon = card.icon;
        const isSelected = selectedStatus === card.statusKey;
        const value = card.getValue(stats);

        return (
          <Card
            key={card.key}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectStatusAction?.(card.statusKey);
              }
            }}
            className={cn(
              'group relative overflow-hidden transition-all duration-200 cursor-pointer select-none border',
              isSelected
                ? 'border-primary/70 bg-primary/[0.03] shadow-xs ring-1 ring-primary/40'
                : 'border-border/60 bg-card hover:bg-muted/10',
            )}
            onClick={() => onSelectStatusAction?.(card.statusKey)}
          >
            <div
              className={cn(
                'absolute inset-x-0 top-0 h-1 transition-opacity',
                isSelected
                  ? 'bg-primary opacity-100'
                  : 'bg-transparent opacity-0 group-hover:bg-primary/20 group-hover:opacity-100',
              )}
            />

            <CardContent className="p-4 sm:p-5">
              <div className="flex items-start justify-between">
                <span className="text-xs font-medium text-muted-foreground line-clamp-1">
                  {card.label}
                </span>
                <div
                  className={cn(
                    'flex size-8 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-110',
                    card.iconBg,
                  )}
                >
                  <Icon className="size-4" />
                </div>
              </div>

              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  {value}
                </span>
                <span className="text-xs font-medium text-muted-foreground">
                  DN
                </span>

                {isSelected ? (
                  <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                    <Check className="size-3" />
                    Đang xem
                  </span>
                ) : null}
              </div>

              <p className="mt-1.5 text-xs text-muted-foreground/90 line-clamp-1">
                {card.hint}
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
