'use client';

import { useState } from 'react';

import { ArrowRightLeft, CheckCircle2, Coins, Waves } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { cn } from '@/lib/utils';

import type {
  WasteBreakdownSlice,
  WastewaterParamComparison,
} from '../data/sample-business-overview';

function formatDecimal(value: number): string {
  return new Intl.NumberFormat('vi-VN', {
    maximumFractionDigits: 1,
  }).format(value);
}

type BusinessWasteAndWaterSectionProps = {
  wasteBreakdown: readonly WasteBreakdownSlice[];
  exchangedByproductTons: number;
  recyclingRevenueMillionVnd: number;
  wastewaterParameters: readonly WastewaterParamComparison[];
};

const DONUT_SIZE = 168;
const DONUT_STROKE = 22;
const DONUT_RADIUS = (DONUT_SIZE - DONUT_STROKE) / 2;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

export function BusinessWasteAndWaterSection({
  wasteBreakdown,
  exchangedByproductTons,
  recyclingRevenueMillionVnd,
  wastewaterParameters,
}: BusinessWasteAndWaterSectionProps) {
  const [activeSliceKey, setActiveSliceKey] = useState<
    WasteBreakdownSlice['key'] | null
  >(null);

  const totalWaste = wasteBreakdown.reduce((sum, item) => sum + item.tons, 0);
  const activeSlice =
    wasteBreakdown.find((slice) => slice.key === activeSliceKey) ?? null;

  const donutSegments = wasteBreakdown.reduce<
    {
      slice: WasteBreakdownSlice;
      percent: number;
      dashLength: number;
      dashOffset: number;
    }[]
  >((acc, slice) => {
    const percent = totalWaste > 0 ? (slice.tons / totalWaste) * 100 : 0;
    const dashLength = (percent / 100) * DONUT_CIRCUMFERENCE;
    const consumedLength = acc.reduce((sum, item) => sum + item.dashLength, 0);
    acc.push({
      slice,
      percent,
      dashLength,
      dashOffset: -consumedLength,
    });
    return acc;
  }, []);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="flex flex-col">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle>Cơ cấu chất thải rắn</CardTitle>
              <CardDescription>
                Phân bổ khối lượng theo nhóm trong kỳ báo cáo gần nhất.
              </CardDescription>
            </div>
            <Badge variant="outline">Tấn/kỳ</Badge>
          </div>
        </CardHeader>
        <CardContent className="flex flex-1 flex-col justify-between gap-5">
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <div className="relative shrink-0">
              <svg
                aria-label="Biểu đồ cơ cấu chất thải rắn"
                className="size-42 -rotate-90"
                height={DONUT_SIZE}
                role="img"
                viewBox={`0 0 ${DONUT_SIZE} ${DONUT_SIZE}`}
                width={DONUT_SIZE}
              >
                <circle
                  className="stroke-muted"
                  cx={DONUT_SIZE / 2}
                  cy={DONUT_SIZE / 2}
                  fill="none"
                  r={DONUT_RADIUS}
                  strokeWidth={DONUT_STROKE}
                />
                {donutSegments.map(({ slice, dashLength, dashOffset }) => {
                  const isHighlighted =
                    activeSliceKey === null || activeSliceKey === slice.key;
                  return (
                    <circle
                      className="cursor-pointer transition-opacity duration-150"
                      cx={DONUT_SIZE / 2}
                      cy={DONUT_SIZE / 2}
                      fill="none"
                      key={slice.key}
                      onMouseEnter={() => setActiveSliceKey(slice.key)}
                      onMouseLeave={() => setActiveSliceKey(null)}
                      opacity={isHighlighted ? 1 : 0.35}
                      r={DONUT_RADIUS}
                      stroke={slice.color}
                      strokeDasharray={`${Math.max(dashLength - 2, 0)} ${DONUT_CIRCUMFERENCE}`}
                      strokeDashoffset={dashOffset}
                      strokeWidth={
                        activeSliceKey === slice.key
                          ? DONUT_STROKE + 3
                          : DONUT_STROKE
                      }
                    />
                  );
                })}
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-xl font-bold tabular-nums">
                  {formatDecimal(activeSlice ? activeSlice.tons : totalWaste)}
                </span>
                <span className="max-w-24 truncate text-[11px] text-muted-foreground">
                  {activeSlice ? activeSlice.label : 'Tổng tấn'}
                </span>
              </div>
            </div>

            <div className="w-full flex-1 space-y-2.5">
              {donutSegments.map(({ slice, percent }) => {
                const isActive = activeSliceKey === slice.key;
                return (
                  <button
                    className={cn(
                      'w-full rounded-lg border px-3 py-2 text-left transition-colors',
                      isActive
                        ? 'border-primary/40 bg-accent/50'
                        : 'border-transparent bg-muted/35 hover:bg-muted/60',
                    )}
                    key={slice.key}
                    onBlur={() => setActiveSliceKey(null)}
                    onClick={() =>
                      setActiveSliceKey((prev) =>
                        prev === slice.key ? null : slice.key,
                      )
                    }
                    onFocus={() => setActiveSliceKey(slice.key)}
                    onMouseEnter={() => setActiveSliceKey(slice.key)}
                    onMouseLeave={() => setActiveSliceKey(null)}
                    type="button"
                  >
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="flex items-center gap-2 font-medium">
                        <span
                          aria-hidden="true"
                          className="size-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: slice.color }}
                        />
                        {slice.label}
                      </span>
                      <span className="font-semibold tabular-nums">
                        {formatDecimal(slice.tons)} tấn{' '}
                        <span className="font-normal text-muted-foreground">
                          ({formatDecimal(percent)}%)
                        </span>
                      </span>
                    </div>
                    <p className="mt-0.5 pl-4.5 text-xs text-muted-foreground">
                      {slice.note}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3 border-t pt-4 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-lg bg-muted/40 px-3 py-2.5">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <ArrowRightLeft aria-hidden="true" className="size-4" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  Phụ phẩm đã trao đổi
                </p>
                <p className="text-sm font-semibold tabular-nums">
                  {formatDecimal(exchangedByproductTons)} tấn/kỳ
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg bg-muted/40 px-3 py-2.5">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <Coins aria-hidden="true" className="size-4" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  Doanh thu tái chế
                </p>
                <p className="text-sm font-semibold tabular-nums">
                  {formatDecimal(recyclingRevenueMillionVnd)} triệu đ/tháng
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="flex flex-col">
        <CardHeader>
          <div className="flex items-start justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Waves aria-hidden="true" className="size-4 text-primary" />
                Hiệu quả xử lý nước thải
              </CardTitle>
              <CardDescription>
                So sánh nồng độ đầu vào, đầu ra sau xử lý với ngưỡng QCVN 40.
              </CardDescription>
            </div>
            <Badge className="shrink-0 gap-1" variant="secondary">
              <CheckCircle2
                aria-hidden="true"
                className="size-3.5 text-emerald-600 dark:text-emerald-400"
              />
              Đạt chuẩn
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="flex flex-1 flex-col justify-between gap-4">
          <div className="space-y-4">
            {wastewaterParameters.map((item) => {
              const scaleMax = Math.max(
                item.inputValue,
                item.limitValue,
                item.outputValue,
                1,
              );
              const inputWidth = (item.inputValue / scaleMax) * 100;
              const outputWidth = (item.outputValue / scaleMax) * 100;
              const limitPosition = (item.limitValue / scaleMax) * 100;
              const removalPercent =
                item.inputValue > 0
                  ? Math.round(
                      ((item.inputValue - item.outputValue) / item.inputValue) *
                        100,
                    )
                  : 0;
              const compliant = item.outputValue <= item.limitValue;

              return (
                <div className="space-y-1.5" key={item.parameter}>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground">
                        {item.parameter}
                      </span>
                      <span className="text-muted-foreground">
                        ({item.unit})
                      </span>
                    </div>
                    <div className="flex items-center gap-2 tabular-nums">
                      <span className="text-muted-foreground">
                        Vào {formatDecimal(item.inputValue)} → Ra{' '}
                        <strong className="text-foreground">
                          {formatDecimal(item.outputValue)}
                        </strong>
                      </span>
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[11px] font-medium',
                          compliant
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                            : 'bg-destructive/10 text-destructive',
                        )}
                      >
                        -{removalPercent}%
                      </span>
                    </div>
                  </div>

                  <div className="relative space-y-1 rounded-md bg-muted/30 p-2">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-1 z-10 border-l-2 border-dashed border-amber-500/80"
                      style={{ left: `calc(${limitPosition}% - 1px)` }}
                      title={`Ngưỡng ${item.standardLabel}: ${item.limitValue} ${item.unit}`}
                    />
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-muted-foreground/35"
                        style={{ width: `${inputWidth}%` }}
                      />
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className={cn(
                          'h-full rounded-full',
                          compliant ? 'bg-primary' : 'bg-destructive',
                        )}
                        style={{ width: `${outputWidth}%` }}
                      />
                    </div>
                  </div>

                  <p className="text-right text-[11px] text-muted-foreground tabular-nums">
                    Ngưỡng {item.standardLabel}: ≤{' '}
                    {formatDecimal(item.limitValue)} {item.unit}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t pt-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="size-2.5 rounded-full bg-muted-foreground/35"
              />
              Đầu vào
            </span>
            <span className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="size-2.5 rounded-full bg-primary"
              />
              Đầu ra sau xử lý
            </span>
            <span className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="h-3 border-l-2 border-dashed border-amber-500"
              />
              Ngưỡng QCVN 40
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
