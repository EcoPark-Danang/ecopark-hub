'use client';

import { useCallback, useState, useTransition } from 'react';

import type { Route } from 'next';
import { useRouter } from 'next/navigation';

import { simulateReportSave } from '../report-form-helpers';

export function useReportActions(nextHref: string) {
  const router = useRouter();
  const [isTransitionPending, startTransition] = useTransition();
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const saveDraft = useCallback(() => {
    setIsSaving(true);
    setSaved(false);

    void simulateReportSave().then(() => {
      setIsSaving(false);
      setSaved(true);
    });
  }, []);

  const continueToNextStep = useCallback(() => {
    setSaved(false);

    void simulateReportSave().then(() => {
      startTransition(() => {
        router.push(nextHref as Route);
      });
    });
  }, [nextHref, router]);

  return {
    continueToNextStep,
    isPending: isTransitionPending || isSaving,
    isSaving,
    saveDraft,
    saved,
  };
}
