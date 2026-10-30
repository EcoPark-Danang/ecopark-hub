'use client';

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { toast } from 'sonner';

import {
  createUser,
  disableUser,
  fetchUsers,
  resendUserInvitation,
} from '../api/users.api';
import type { CreateUserInput } from '../schemas';

export const USERS_QUERY_KEY = ['users'] as const;
export function useUsers(params?: {
  search?: string;
  status?: string;
  role?: string;
  page?: number;
  limit?: number;
}) {
  return useQuery({
    queryKey: [...USERS_QUERY_KEY, params],
    queryFn: () => fetchUsers(params),
    placeholderData: keepPreviousData,
  });
}
function invalidate(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: USERS_QUERY_KEY });
}
export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateUserInput) => createUser(input),
    onSuccess: (_, input) => {
      toast.success('Đã gửi lời mời tài khoản', {
        description: `Liên kết kích hoạt đã được gửi tới ${input.email}.`,
      });
      invalidate(queryClient);
    },
    onError: (error) =>
      toast.error('Không thể tạo tài khoản', {
        description:
          error instanceof Error ? error.message : 'Vui lòng thử lại.',
      }),
  });
}
export function useResendUserInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => resendUserInvitation(id),
    onSuccess: () => {
      toast.success('Đã gửi lại lời mời');
      invalidate(queryClient);
    },
    onError: (error) =>
      toast.error('Không thể gửi lại lời mời', {
        description:
          error instanceof Error ? error.message : 'Vui lòng thử lại.',
      }),
  });
}
export function useDisableUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => disableUser(id),
    onSuccess: () => {
      toast.success('Đã vô hiệu hóa tài khoản');
      invalidate(queryClient);
    },
    onError: (error) =>
      toast.error('Không thể vô hiệu hóa tài khoản', {
        description:
          error instanceof Error ? error.message : 'Vui lòng thử lại.',
      }),
  });
}
