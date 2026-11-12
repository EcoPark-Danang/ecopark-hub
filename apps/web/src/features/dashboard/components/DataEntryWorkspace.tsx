import type { ReactNode } from 'react';

import type { Route } from 'next';
import Link from 'next/link';

import {
  Building2,
  ClipboardList,
  FileText,
  FileWarning,
  Search,
} from 'lucide-react';

import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';

import { WorkspaceActionCard } from './WorkspaceActionCard';
import { WorkspaceSection } from './WorkspaceSection';

export type DataEntryWorkspaceProps = {
  actions: {
    create: { label: ReactNode; href: Route };
    lookup: { label: ReactNode; href: Route };
    report: { label: ReactNode; href: Route };
  };
  recentRecords: string[];
  drafts: string[];
  validationIssues: string[];
};

export function DataEntryWorkspace({
  actions,
  recentRecords,
  drafts,
  validationIssues,
}: DataEntryWorkspaceProps) {
  return (
    <div>
      <PageHeader
        description="Số hóa hồ sơ doanh nghiệp thuộc Ecopark Hub theo từng bước rõ ràng và kiểm soát trùng lặp trước khi lưu."
        title="Nhập dữ liệu doanh nghiệp"
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <WorkspaceActionCard
          action={
            <Button asChild className="w-full" size="lg">
              <Link href={actions.create.href}>
                <Building2 aria-hidden="true" className="size-4" />
                {actions.create.label}
              </Link>
            </Button>
          }
          description="Bắt đầu hồ sơ mới sau khi đã xác nhận doanh nghiệp chưa tồn tại trong hệ thống."
          title="Tạo doanh nghiệp mới"
        >
          <p className="text-sm text-muted-foreground">
            Nhập thông tin nền tảng, lưu bản nháp và tiếp tục hoàn thiện khi có
            đủ dữ liệu.
          </p>
        </WorkspaceActionCard>
        <WorkspaceActionCard
          action={
            <Button asChild className="w-full" size="lg" variant="outline">
              <Link href={actions.lookup.href}>
                <Search aria-hidden="true" className="size-4" />
                {actions.lookup.label}
              </Link>
            </Button>
          }
          description="Tra cứu theo mã số thuế hoặc tên trước khi tạo hồ sơ mới."
          title="Kiểm tra trùng lặp"
        >
          <p className="text-sm text-muted-foreground">
            Giảm hồ sơ trùng và bảo đảm dữ liệu mới được gắn đúng doanh nghiệp.
          </p>
        </WorkspaceActionCard>
        <WorkspaceActionCard
          action={
            <Button asChild className="w-full" size="lg" variant="outline">
              <Link href={actions.report.href}>
                <FileText aria-hidden="true" className="size-4" />
                {actions.report.label}
              </Link>
            </Button>
          }
          description="Khai báo thông tin môi trường của doanh nghiệp theo quy trình từng bước."
          title="Tạo báo cáo doanh nghiệp"
        >
          <p className="text-sm text-muted-foreground">
            Bắt đầu báo cáo mới hoặc tiếp tục hoàn thiện các bước đã có.
          </p>
        </WorkspaceActionCard>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <WorkspaceSection
          description="Các hồ sơ đã bắt đầu nhưng chưa hoàn tất."
          title="Bản nháp gần đây"
        >
          {drafts.length ? (
            <ul className="space-y-2 text-sm">
              {drafts.map((draft) => (
                <li className="rounded-md border p-3" key={draft}>
                  {draft}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              description="Bản nháp chưa hoàn tất sẽ xuất hiện tại đây."
              title="Chưa có bản nháp"
            />
          )}
        </WorkspaceSection>

        <WorkspaceSection
          description="Những hồ sơ vừa được lưu thành công."
          title="Hồ sơ vừa tạo"
        >
          {recentRecords.length ? (
            <ul className="space-y-2 text-sm">
              {recentRecords.map((record) => (
                <li className="rounded-md border p-3" key={record}>
                  {record}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              description="Hồ sơ mới sẽ được ghi nhận sau khi hoàn tất bước lưu."
              title="Chưa có hồ sơ mới"
            />
          )}
        </WorkspaceSection>

        <WorkspaceSection
          description="Các trường hợp cần rà soát trước khi tiếp tục."
          title="Lỗi cần xử lý"
        >
          {validationIssues.length ? (
            <ul className="space-y-2 text-sm">
              {validationIssues.map((issue) => (
                <li className="flex gap-2 rounded-md border p-3" key={issue}>
                  <FileWarning
                    aria-hidden="true"
                    className="mt-0.5 size-4 text-destructive"
                  />
                  <span>{issue}</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              description="Lỗi xác thực hoặc dữ liệu thiếu sẽ được gom tại đây."
              title="Không có lỗi cần xử lý"
            />
          )}
        </WorkspaceSection>
      </div>

      <div className="mt-6 rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
        <div className="flex items-start gap-3">
          <ClipboardList aria-hidden="true" className="mt-0.5 size-4" />
          <p>
            Quy trình nhập liệu dài sẽ được triển khai theo từng bước; workspace
            này giữ vai trò điểm bắt đầu và theo dõi tiến độ, chưa thay thế
            schema nghiệp vụ của form chi tiết.
          </p>
        </div>
      </div>
    </div>
  );
}
