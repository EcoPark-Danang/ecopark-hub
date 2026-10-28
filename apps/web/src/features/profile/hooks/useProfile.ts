'use client';

import { useRouter } from 'next/navigation';

import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';

import { changePassword, updateProfile } from '../api/profile.api';

export function useUpdateProfile() {
  const router = useRouter();

  return useMutation({
    mutationFn: updateProfile,
    onSuccess: () => {
      router.refresh();
      toast.success('Đã cập nhật hồ sơ.');
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: changePassword,
    onSuccess: () => toast.success('Đã đổi mật khẩu.'),
  });
}
