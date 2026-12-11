'use client';

import { useState } from 'react';

import type { Route } from 'next';
import Link from 'next/link';

import {
  Building2,
  CircleAlert,
  Factory,
  FileText,
  Flame,
  Pencil,
  UserCheck,
} from 'lucide-react';

import { PageHeader } from '@/components/shared/PageHeader';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  REPORT_HISTORY_STATUS_CLASSES,
  REPORT_HISTORY_STATUS_LABELS,
} from '@/features/report-history/constants';

import type { BusinessInformationData, BusinessInformationTab } from '../types';
import {
  OPERATING_STATUS_CLASSES,
  OPERATING_STATUS_LABELS,
} from '../utils/business-information.mapper';
import { BusinessEmissionSourcesTab } from './BusinessEmissionSourcesTab';
import { BusinessGeneralInfoTab } from './BusinessGeneralInfoTab';
import { BusinessProductionTab } from './BusinessProductionTab';
import { BusinessReporterTab } from './BusinessReporterTab';

const TAB_ITEMS: readonly {
  value: BusinessInformationTab;
  label: string;
  icon: typeof Building2;
}[] = [
  { value: 'thong-tin-chung', label: 'Thông tin chung', icon: Building2 },
  { value: 'san-xuat', label: 'Sản xuất', icon: Factory },
  { value: 'nguoi-nop-bao-cao', label: 'Người nộp báo cáo', icon: UserCheck },
  { value: 'nguon-thai', label: 'Nguồn thải', icon: Flame },
];

type BusinessInformationTabsProps = {
  data: BusinessInformationData;
  initialTab?: BusinessInformationTab;
};

export function BusinessInformationTabs({
  data,
  initialTab = 'thong-tin-chung',
}: BusinessInformationTabsProps) {
  const [activeTab, setActiveTab] =
    useState<BusinessInformationTab>(initialTab);
  const { business, sourceReport } = data;

  function handleTabChange(nextValue: string) {
    const nextTab = nextValue as BusinessInformationTab;
    setActiveTab(nextTab);

    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (nextTab === 'thong-tin-chung') {
        url.searchParams.delete('tab');
      } else {
        url.searchParams.set('tab', nextTab);
      }
      window.history.replaceState(null, '', url.toString());
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild size="sm" variant="outline">
              <Link href={'/doanh-nghiep/xac-nhan-thong-tin' as Route}>
                <Pencil aria-hidden="true" className="size-4" />
                Cập nhật thông tin
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link href={'/doanh-nghiep/bao-cao/nop-bao-cao' as Route}>
                <FileText aria-hidden="true" className="size-4" />
                Nộp báo cáo
              </Link>
            </Button>
          </div>
        }
        description="Xem tổng quan thông tin chung, hoạt động sản xuất, người nộp báo cáo và nguồn thải của doanh nghiệp."
        title="Thông tin doanh nghiệp"
      />

      {!business.onboardedAt ? (
        <Alert>
          <CircleAlert aria-hidden="true" className="size-4" />
          <AlertTitle>Hồ sơ doanh nghiệp chưa được xác nhận</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>
              Vui lòng kiểm tra và xác nhận thông tin cơ bản trước khi bắt đầu
              gửi báo cáo định kỳ.
            </span>
            <Button asChild size="sm" variant="outline">
              <Link href={'/doanh-nghiep/xac-nhan-thong-tin' as Route}>
                Xác nhận ngay
              </Link>
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      <Card>
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                className={OPERATING_STATUS_CLASSES[business.operatingStatus]}
                variant="outline"
              >
                {OPERATING_STATUS_LABELS[business.operatingStatus]}
              </Badge>
              <Badge variant={business.isFdi ? 'secondary' : 'outline'}>
                {business.isFdi ? 'FDI' : 'Trong nước'}
              </Badge>
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                MST: {business.taxCode}
              </span>
            </div>

            <div className="space-y-0.5">
              <h2 className="text-lg font-semibold tracking-tight text-foreground break-words">
                {business.name}
              </h2>
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Building2 aria-hidden="true" className="size-3.5 shrink-0" />
                <span>{business.zone.name}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-col items-start gap-1.5 text-xs text-muted-foreground sm:items-end">
            <span>
              Chu kỳ báo cáo:{' '}
              <strong className="font-semibold text-foreground">
                {business.reportCycleType?.name ?? 'Chưa thiết lập'}
              </strong>
            </span>
            {sourceReport ? (
              <div className="flex flex-wrap items-center gap-2">
                <span>
                  Dữ liệu báo cáo:{' '}
                  <strong className="font-medium text-foreground">
                    {sourceReport.periodName}
                  </strong>
                </span>
                <Badge
                  className={REPORT_HISTORY_STATUS_CLASSES[sourceReport.status]}
                  variant="outline"
                >
                  {REPORT_HISTORY_STATUS_LABELS[sourceReport.status]}
                </Badge>
              </div>
            ) : (
              <span>Chưa có báo cáo môi trường nào được ghi nhận</span>
            )}
          </div>
        </CardContent>
      </Card>

      <Tabs
        className="space-y-5"
        onValueChange={handleTabChange}
        value={activeTab}
      >
        <div className="overflow-x-auto pb-1">
          <TabsList className="h-auto w-full justify-start gap-1 p-1 sm:w-fit">
            {TAB_ITEMS.map(({ value, label, icon: Icon }) => (
              <TabsTrigger
                className="gap-2 px-3.5 py-2"
                key={value}
                value={value}
              >
                <Icon aria-hidden="true" className="size-4" />
                <span>{label}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <TabsContent value="thong-tin-chung">
          <BusinessGeneralInfoTab data={data} />
        </TabsContent>

        <TabsContent value="san-xuat">
          <BusinessProductionTab data={data} />
        </TabsContent>

        <TabsContent value="nguoi-nop-bao-cao">
          <BusinessReporterTab data={data} />
        </TabsContent>

        <TabsContent value="nguon-thai">
          <BusinessEmissionSourcesTab data={data} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
