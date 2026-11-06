import { Suspense } from 'react';

import type { Metadata } from 'next';

import { ActivationForm } from '@/features/auth/components/ActivationForm';
import { ActivationLoadingState } from '@/features/auth/components/ActivationLoadingState';
import type { ActivationPreview } from '@/features/auth/schemas';
import { previewActivation } from '@/features/auth/server';

export const metadata: Metadata = { title: 'Kích hoạt tài khoản' };

export default function ActivationPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<ActivationLoadingState />}>
      <ActivationContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ActivationContent({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const params = await searchParams;
  const token = typeof params.token === 'string' ? params.token : '';

  if (!token) {
    return <ActivationForm preview={{ status: 'invalid' }} token="" />;
  }

  let preview: ActivationPreview;

  try {
    preview = await previewActivation(token);
  } catch {
    preview = { status: 'invalid' };
  }

  return <ActivationForm preview={preview} token={token} />;
}
