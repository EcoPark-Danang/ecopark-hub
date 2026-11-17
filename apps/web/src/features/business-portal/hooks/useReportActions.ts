'use client';

import { useCallback, useTransition } from 'react';

import type { Route } from 'next';
import { useRouter } from 'next/navigation';

import { simulateReportSave } from '../report-form-helpers';

export function useReportActions(nextHref: string) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const continueToNextStep = useCallback(
    (payload?: unknown) => {
      void simulateReportSave(payload).then(() => {
        startTransition(() => {
          router.push(nextHref as Route);
        });
      });
    },
    [nextHref, router],
  );

  return {
    continueToNextStep,
    isPending,
  };
}
