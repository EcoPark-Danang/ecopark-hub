import type { Metadata } from 'next';

import { ResetPasswordForm } from '@/features/auth/components/ResetPasswordForm';
import { previewPasswordReset } from '@/features/auth/server';

export const metadata: Metadata = { title: 'Tạo mật khẩu mới' };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const params = await searchParams;
  const token = typeof params.token === 'string' ? params.token : '';

  if (!token) {
    return <ResetPasswordForm isValid={false} token="" />;
  }

  let isValid: boolean;

  try {
    const preview = await previewPasswordReset(token);
    isValid = preview.status === 'valid';
  } catch {
    isValid = false;
  }

  return <ResetPasswordForm isValid={isValid} token={token} />;
}
