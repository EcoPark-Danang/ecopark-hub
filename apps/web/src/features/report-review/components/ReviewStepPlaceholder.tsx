import { ClipboardList } from 'lucide-react';

export function ReviewStepPlaceholder({ stepLabel }: { stepLabel: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-[4px] border border-dashed border-slate-200 bg-slate-50 px-6 py-12 text-center">
      <ClipboardList aria-hidden="true" className="size-6 text-slate-400" />
      <p className="text-sm font-semibold text-slate-700">{stepLabel}</p>
      <p className="max-w-md text-xs leading-5 text-slate-500">
        Nội dung rà soát của bước này đang được hoàn thiện.
      </p>
    </div>
  );
}
