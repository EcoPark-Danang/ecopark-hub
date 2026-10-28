import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
  title: 'Đăng ký',
};

export default function RegisterPage() {
  redirect('/dang-nhap');
}
