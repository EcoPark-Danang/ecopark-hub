'use client';

import { useRouter } from 'next/navigation';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { logout } from '../api/auth.api';

export function useLogout() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => logout(),
    onError: () => {
      toast.error('Không thể đăng xuất. Vui lòng thử lại.');
    },
    onSuccess: () => {
      queryClient.clear();
      router.replace('/dang-nhap');
      router.refresh();
    },
  });
}
