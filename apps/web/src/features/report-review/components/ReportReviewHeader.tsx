import Link from 'next/link';

import { Clock, FileDown } from 'lucide-react';

import { Button } from '@/components/ui/button';

import type { ReportReviewDetail } from '../types';
import { formatReviewDateTime } from '../utils/format';

const HEADER_ACTION_CLASS =
  'h-[30px] gap-1.5 rounded-[4px] border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 shadow-none hover:bg-slate-50 has-[>svg]:px-3 [&_svg]:size-3.5 [&_svg]:text-slate-500';

function InfoItem({
  label,
  value,
  emphasis = false,
}: {
  label: string;
  value: string;
  emphasis?: boolean;
}) {
  return (
    <div className="flex items-center gap-1.5 text-xs leading-4">
      <dt className="text-slate-400">{label}</dt>
      <dd
        className={
          emphasis
            ? 'font-semibold text-slate-800'
            : 'font-medium text-slate-800'
        }
      >
        {value}
      </dd>
    </div>
  );
}

export function ReportReviewHeader({
  detail,
  onExportPdf,
  onOpenHistory,
}: {
  detail: ReportReviewDetail;
  onExportPdf: () => void;
  onOpenHistory: () => void;
}) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-[1720px] flex-col gap-1.5 px-4 py-3.5 sm:px-6">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-2 text-xs leading-4 text-slate-500">
            <li>
              <Link className="hover:text-slate-700" href="/bao-cao/danh-sach">
                Báo cáo môi trường
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link className="hover:text-slate-700" href="/bao-cao/duyet">
                {detail.statusLabel}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-medium text-slate-800">
              {detail.businessName}
            </li>
          </ol>
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-3 pb-1.5 pt-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-xl font-bold leading-7 tracking-[-0.5px] text-slate-900">
              Thẩm định báo cáo môi trường
            </h1>
            <span className="rounded-[4px] border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium leading-4 text-emerald-800">
              {detail.statusLabel}
            </span>
            <span className="rounded-[4px] border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs leading-4 text-emerald-700">
              {detail.periodLabel}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              className={HEADER_ACTION_CLASS}
              onClick={onExportPdf}
              type="button"
              variant="outline"
            >
              <FileDown aria-hidden="true" />
              Xuất PDF báo cáo
            </Button>
            <Button
              className={HEADER_ACTION_CLASS}
              onClick={onOpenHistory}
              type="button"
              variant="outline"
            >
              <Clock aria-hidden="true" />
              Lịch sử nộp &amp; thẩm định
            </Button>
          </div>
        </div>

        <dl className="flex flex-wrap items-center gap-x-10 gap-y-2 border-t border-slate-100 pt-3">
          <InfoItem
            emphasis
            label="Doanh nghiệp:"
            value={detail.businessName}
          />
          <InfoItem label="KCN:" value={detail.zoneLabel} />
          <InfoItem label="Người nộp:" value={detail.submitterLabel} />
          <InfoItem
            label="Ngày nộp:"
            value={formatReviewDateTime(detail.submittedAt)}
          />
        </dl>
      </div>
    </header>
  );
}
