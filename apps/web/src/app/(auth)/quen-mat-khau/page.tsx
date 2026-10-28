import type { Metadata } from 'next';

import { ForgotPasswordForm } from '@/features/auth/components/ForgotPasswordForm';

export const metadata: Metadata = { title: 'Đặt lại mật khẩu' };

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
