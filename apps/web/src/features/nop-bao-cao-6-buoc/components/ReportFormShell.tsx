'use client';

import type { ReportFormShellProps } from '../types/report-form';
import { ReportStepProgress } from './ReportStepProgress';

export function ReportFormShell({
  title,
  description,
  currentStep,
  completedSteps,
  alert,
  children,
  footer,
}: ReportFormShellProps) {
  return (
    <main className="report-form-shell min-h-screen overflow-x-hidden bg-[#f0f2f5] px-4 py-8 text-slate-800 antialiased sm:px-6 lg:px-8">
      <div className="mx-auto min-w-0 max-w-5xl space-y-6">
        <header className="rounded-lg border border-slate-100 bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {title}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        </header>
        <section className="min-w-0 space-y-8 rounded-lg border border-slate-100 bg-white p-4 shadow-sm sm:p-10">
          <ReportStepProgress
            completedSteps={completedSteps}
            currentStep={currentStep}
          />
          {alert}
          {children}
          {footer ? (
            <footer className="border-t border-slate-200/80 pt-8">
              {footer}
            </footer>
          ) : null}
        </section>
      </div>
    </main>
  );
}
