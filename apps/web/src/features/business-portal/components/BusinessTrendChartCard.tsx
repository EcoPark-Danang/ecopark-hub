'use client';

import { useState } from 'react';

import {
  Droplets,
  Flame,
  Recycle,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Zap,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

import type {
  TrendDomainConfig,
  TrendDomainKey,
  TrendRange,
  TrendSeriesPoint,
} from '../data/sample-business-overview';

const DOMAIN_ICONS = {
  wastewater: Droplets,
  'solid-waste': Recycle,
  energy: Zap,
  emissions: Flame,
} as const;

const DOMAIN_ORDER: readonly TrendDomainKey[] = [
  'wastewater',
  'solid-waste',
  'energy',
  'emissions',
];

const CHART_WIDTH = 720;
const CHART_HEIGHT = 250;
const PADDING = { top: 24, right: 24, bottom: 34, left: 52 };

function formatViNumber(value: number): string {
  return new Intl.NumberFormat('vi-VN', {
    maximumFractionDigits: value >= 100 ? 0 : 1,
  }).format(value);
}

function getNiceMax(rawMax: number): number {
  if (rawMax <= 0) return 10;
  const magnitude = 10 ** Math.floor(Math.log10(rawMax));
  const normalized = rawMax / magnitude;
  if (normalized <= 1.2) return 1.2 * magnitude;
  if (normalized <= 1.5) return 1.5 * magnitude;
  if (normalized <= 2) return 2 * magnitude;
  if (normalized <= 2.5) return 2.5 * magnitude;
  if (normalized <= 3) return 3 * magnitude;
  if (normalized <= 4) return 4 * magnitude;
  if (normalized <= 5) return 5 * magnitude;
  if (normalized <= 6) return 6 * magnitude;
  if (normalized <= 8) return 8 * magnitude;
  return 10 * magnitude;
}

function buildLinePath(points: readonly { x: number; y: number }[]): string {
  return points
    .map(
      (point, index) =>
        `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`,
    )
    .join(' ');
}

function buildAreaPath(
  points: readonly { x: number; y: number }[],
  baselineY: number,
): string {
  if (points.length === 0) return '';
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last) return '';
  return `${buildLinePath(points)} L ${last.x.toFixed(1)} ${baselineY.toFixed(1)} L ${first.x.toFixed(1)} ${baselineY.toFixed(1)} Z`;
}

function getPointTotal(point: TrendSeriesPoint, kind: 'area' | 'stacked-bar') {
  if (kind === 'stacked-bar') {
    return point.primary + (point.secondary ?? 0) + (point.tertiary ?? 0);
  }
  return point.primary;
}

type BusinessTrendChartCardProps = {
  trends: Record<TrendDomainKey, TrendDomainConfig>;
};

export function BusinessTrendChartCard({
  trends,
}: BusinessTrendChartCardProps) {
  const [domain, setDomain] = useState<TrendDomainKey>('wastewater');
  const [range, setRange] = useState<TrendRange>('5y');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const config = trends[domain];
  const visibleData = range === '3y' ? config.data.slice(-3) : [...config.data];
  const activeIndex =
    hoveredIndex !== null && hoveredIndex < visibleData.length
      ? hoveredIndex
      : visibleData.length - 1;
  const activePoint = visibleData[activeIndex];
  const previousPoint = activeIndex > 0 ? visibleData[activeIndex - 1] : null;

  const activeHeadline = activePoint
    ? getPointTotal(activePoint, config.chartKind)
    : 0;
  const previousHeadline = previousPoint
    ? getPointTotal(previousPoint, config.chartKind)
    : null;
  const deltaPercent =
    previousHeadline && previousHeadline > 0
      ? ((activeHeadline - previousHeadline) / previousHeadline) * 100
      : null;

  const plotWidth = CHART_WIDTH - PADDING.left - PADDING.right;
  const plotHeight = CHART_HEIGHT - PADDING.top - PADDING.bottom;
  const baselineY = PADDING.top + plotHeight;

  const rawMax = Math.max(
    ...visibleData.map((point) =>
      config.chartKind === 'stacked-bar'
        ? point.primary + (point.secondary ?? 0) + (point.tertiary ?? 0)
        : Math.max(point.primary, point.secondary ?? 0, point.tertiary ?? 0),
    ),
    1,
  );
  const yMax = getNiceMax(rawMax * 1.08);
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    value: yMax * ratio,
    y: baselineY - plotHeight * ratio,
  }));

  const getX = (index: number) => {
    if (visibleData.length <= 1) return PADDING.left + plotWidth / 2;
    if (config.chartKind === 'stacked-bar') {
      const slot = plotWidth / visibleData.length;
      return PADDING.left + slot * index + slot / 2;
    }
    const step = plotWidth / (visibleData.length - 1);
    return PADDING.left + step * index;
  };

  const getY = (value: number) => baselineY - (value / yMax) * plotHeight;
  const barWidth = Math.min(
    54,
    Math.max(28, plotWidth / (visibleData.length * 2.2)),
  );

  return (
    <Card>
      <CardHeader className="gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle>Biểu đồ xu hướng nhiều năm</CardTitle>
              <Badge variant="outline">{config.unit}</Badge>
            </div>
            <CardDescription>{config.description}</CardDescription>
          </div>

          <div
            aria-label="Khoảng thời gian biểu đồ xu hướng"
            className="inline-flex w-fit items-center rounded-lg border bg-muted/40 p-0.5"
            role="group"
          >
            {(['3y', '5y'] as const).map((option) => (
              <Button
                aria-pressed={range === option}
                className="h-7 px-2.5 text-xs"
                key={option}
                onClick={() => {
                  setRange(option);
                  setHoveredIndex(null);
                }}
                size="sm"
                type="button"
                variant={range === option ? 'default' : 'ghost'}
              >
                {option === '3y' ? '3 năm' : '5 năm'}
              </Button>
            ))}
          </div>
        </div>

        <Tabs
          onValueChange={(value) => {
            setDomain(value as TrendDomainKey);
            setHoveredIndex(null);
          }}
          value={domain}
        >
          <TabsList className="h-auto w-full flex-wrap justify-start gap-1 sm:w-fit">
            {DOMAIN_ORDER.map((key) => {
              const Icon = DOMAIN_ICONS[key];
              return (
                <TabsTrigger
                  className="flex-none px-3 py-1.5"
                  key={key}
                  value={key}
                >
                  <Icon aria-hidden="true" className="size-3.5" />
                  {trends[key].label}
                </TabsTrigger>
              );
            })}
          </TabsList>
        </Tabs>
      </CardHeader>

      <CardContent className="space-y-4">
        {activePoint && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/30 px-4 py-3">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Năm {activePoint.year}
                </p>
                <div className="flex items-baseline gap-2">
                  <span className="text-lg font-semibold tabular-nums">
                    {formatViNumber(activeHeadline)} {config.unit}
                  </span>
                  {deltaPercent !== null && (
                    <span
                      className={cn(
                        'inline-flex items-center gap-0.5 text-xs font-medium tabular-nums',
                        deltaPercent <= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-amber-600 dark:text-amber-400',
                      )}
                    >
                      {deltaPercent <= 0 ? (
                        <TrendingDown aria-hidden="true" className="size-3.5" />
                      ) : (
                        <TrendingUp aria-hidden="true" className="size-3.5" />
                      )}
                      {deltaPercent > 0 ? '+' : ''}
                      {formatViNumber(deltaPercent)}% so với{' '}
                      {previousPoint?.year}
                    </span>
                  )}
                </div>
              </div>

              <div className="hidden h-8 w-px bg-border sm:block" />

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                {config.series.map((series) => {
                  const rawValue = activePoint[series.key];
                  if (rawValue === undefined) return null;
                  return (
                    <div
                      className="flex items-center gap-1.5 text-xs"
                      key={series.key}
                    >
                      <span
                        aria-hidden="true"
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: series.color }}
                      />
                      <span className="text-muted-foreground">
                        {series.label}:
                      </span>
                      <span className="font-semibold tabular-nums">
                        {formatViNumber(rawValue)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <div className="w-full overflow-x-auto">
          <svg
            aria-label={config.title}
            className="h-64 w-full min-w-[520px]"
            onMouseLeave={() => setHoveredIndex(null)}
            role="img"
            viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          >
            <defs>
              <linearGradient
                id={`trend-area-gradient-${domain}`}
                x1="0"
                x2="0"
                y1="0"
                y2="1"
              >
                <stop
                  offset="0%"
                  stopColor={config.series[0]?.color ?? 'var(--primary)'}
                  stopOpacity="0.24"
                />
                <stop
                  offset="100%"
                  stopColor={config.series[0]?.color ?? 'var(--primary)'}
                  stopOpacity="0.02"
                />
              </linearGradient>
            </defs>

            {yTicks.map((tick) => (
              <g key={tick.value}>
                <line
                  className="stroke-border/80"
                  strokeDasharray={tick.value === 0 ? undefined : '4 4'}
                  strokeWidth="1"
                  x1={PADDING.left}
                  x2={CHART_WIDTH - PADDING.right}
                  y1={tick.y}
                  y2={tick.y}
                />
                <text
                  className="fill-muted-foreground text-[11px]"
                  dominantBaseline="middle"
                  textAnchor="end"
                  x={PADDING.left - 10}
                  y={tick.y}
                >
                  {formatViNumber(tick.value)}
                </text>
              </g>
            ))}

            {config.chartKind === 'area' ? (
              <>
                {config.series.map((series) => {
                  const pts = visibleData
                    .map((point, index) => {
                      const val = point[series.key];
                      if (val === undefined) return null;
                      return { x: getX(index), y: getY(val), value: val };
                    })
                    .filter(
                      (pt): pt is { x: number; y: number; value: number } =>
                        pt !== null,
                    );

                  if (pts.length === 0) return null;

                  return (
                    <g key={series.key}>
                      {series.key === 'primary' && (
                        <path
                          d={buildAreaPath(pts, baselineY)}
                          fill={`url(#trend-area-gradient-${domain})`}
                        />
                      )}
                      <path
                        d={buildLinePath(pts)}
                        fill="none"
                        stroke={series.color}
                        strokeDasharray={series.dashed ? '6 4' : undefined}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={series.key === 'primary' ? 2.75 : 2}
                      />
                    </g>
                  );
                })}

                {activePoint && (
                  <line
                    className="stroke-primary/40"
                    strokeDasharray="3 3"
                    strokeWidth="1.5"
                    x1={getX(activeIndex)}
                    x2={getX(activeIndex)}
                    y1={PADDING.top}
                    y2={baselineY}
                  />
                )}

                {visibleData.map((point, index) => {
                  const x = getX(index);
                  const isActive = index === activeIndex;

                  return (
                    <g
                      className="cursor-pointer"
                      key={point.year}
                      onMouseEnter={() => setHoveredIndex(index)}
                    >
                      <rect
                        fill="transparent"
                        height={plotHeight + 24}
                        width={plotWidth / visibleData.length}
                        x={x - plotWidth / (visibleData.length * 2)}
                        y={PADDING.top}
                      />
                      {config.series.map((series) => {
                        const val = point[series.key];
                        if (val === undefined || series.dashed) return null;
                        const y = getY(val);
                        return (
                          <circle
                            className="transition-all"
                            cx={x}
                            cy={y}
                            fill="var(--card)"
                            key={series.key}
                            r={isActive ? 5.5 : 3.75}
                            stroke={series.color}
                            strokeWidth={isActive ? 3 : 2.25}
                          />
                        );
                      })}
                      <text
                        className={cn(
                          'text-[12px] transition-colors',
                          isActive
                            ? 'fill-foreground font-semibold'
                            : 'fill-muted-foreground',
                        )}
                        textAnchor="middle"
                        x={x}
                        y={CHART_HEIGHT - 10}
                      >
                        {point.year}
                      </text>
                    </g>
                  );
                })}
              </>
            ) : (
              visibleData.map((point, index) => {
                const centerX = getX(index);
                const x = centerX - barWidth / 2;
                const isActive = index === activeIndex;
                const primaryH = (point.primary / yMax) * plotHeight;
                const secondaryVal = point.secondary ?? 0;
                const tertiaryVal = point.tertiary ?? 0;
                const secondaryH = (secondaryVal / yMax) * plotHeight;
                const tertiaryH = (tertiaryVal / yMax) * plotHeight;

                const primaryY = baselineY - primaryH;
                const secondaryY = primaryY - secondaryH;
                const tertiaryY = secondaryY - tertiaryH;
                const total = point.primary + secondaryVal + tertiaryVal;

                return (
                  <g
                    className="cursor-pointer"
                    key={point.year}
                    onMouseEnter={() => setHoveredIndex(index)}
                  >
                    {isActive && (
                      <rect
                        className="fill-muted/50"
                        height={plotHeight}
                        rx="6"
                        width={barWidth + 16}
                        x={x - 8}
                        y={PADDING.top}
                      />
                    )}
                    <rect
                      fill={config.series[0]?.color ?? 'var(--primary)'}
                      height={primaryH}
                      opacity={isActive ? 1 : 0.85}
                      width={barWidth}
                      x={x}
                      y={primaryY}
                    />
                    {secondaryH > 0 && (
                      <rect
                        fill={config.series[1]?.color ?? 'var(--chart-2)'}
                        height={secondaryH}
                        opacity={isActive ? 1 : 0.85}
                        width={barWidth}
                        x={x}
                        y={secondaryY}
                      />
                    )}
                    {tertiaryH > 0 && (
                      <rect
                        fill={config.series[2]?.color ?? 'var(--chart-1)'}
                        height={tertiaryH}
                        opacity={isActive ? 1 : 0.85}
                        rx="4"
                        width={barWidth}
                        x={x}
                        y={tertiaryY}
                      />
                    )}
                    <text
                      className={cn(
                        'text-[11px] tabular-nums',
                        isActive
                          ? 'fill-foreground font-semibold'
                          : 'fill-muted-foreground',
                      )}
                      textAnchor="middle"
                      x={centerX}
                      y={Math.max(PADDING.top + 10, tertiaryY - 6)}
                    >
                      {formatViNumber(total)}
                    </text>
                    <text
                      className={cn(
                        'text-[12px]',
                        isActive
                          ? 'fill-foreground font-semibold'
                          : 'fill-muted-foreground',
                      )}
                      textAnchor="middle"
                      x={centerX}
                      y={CHART_HEIGHT - 10}
                    >
                      {point.year}
                    </text>
                  </g>
                );
              })
            )}
          </svg>
        </div>

        <div className="flex items-start gap-2 rounded-lg border border-primary/15 bg-primary/5 px-3.5 py-2.5 text-xs text-muted-foreground">
          <Sparkles
            aria-hidden="true"
            className="mt-0.5 size-3.5 shrink-0 text-primary"
          />
          <span>{config.insight}</span>
        </div>
      </CardContent>
    </Card>
  );
}
