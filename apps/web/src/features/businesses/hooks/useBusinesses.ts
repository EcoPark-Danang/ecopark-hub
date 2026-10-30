'use client';

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { toast } from 'sonner';

import { INVITATION_EXPIRY_HOURS } from '@/config/invitation';

import {
  type FetchBusinessesParams,
  createBusiness,
  fetchBusinesses,
  sendBulkBusinessInvitations,
  sendBusinessInvitation,
} from '../api/businesses.api';
import type { CreateBusinessInput } from '../schemas';
import type { Business } from '../types';

export const BUSINESSES_QUERY_KEY = ['businesses'] as const;

export function useBusinesses(params?: FetchBusinessesParams) {
  return useQuery({
    queryKey: [...BUSINESSES_QUERY_KEY, params],
    queryFn: () => fetchBusinesses(params),
    placeholderData: keepPreviousData,
  });
}

export function useCreateBusiness() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateBusinessInput) => createBusiness(input),
    onSuccess: (data) => {
      toast.success('Đã thêm doanh nghiệp thành công', {
        description: `Doanh nghiệp "${data.name}" đã được lưu vào hệ thống.`,
      });
      void queryClient.invalidateQueries({ queryKey: BUSINESSES_QUERY_KEY });
    },
    onError: (error) => {
      toast.error('Không thể tạo doanh nghiệp', {
        description:
          error instanceof Error
            ? error.message
            : 'Đã xảy ra lỗi khi lưu thông tin doanh nghiệp.',
      });
    },
  });
}

export function useSendInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ business }: { business: Business }) =>
      sendBusinessInvitation(business.id),
    onSuccess: (_, { business }) => {
      toast.success('Đã gửi email kích hoạt', {
        description: `Liên kết kích hoạt ${INVITATION_EXPIRY_HOURS} giờ đã được gửi tới ${business.email ?? business.name}.`,
      });
      void queryClient.invalidateQueries({ queryKey: BUSINESSES_QUERY_KEY });
    },
    onError: (error) => {
      toast.error('Gửi email kích hoạt thất bại', {
        description:
          error instanceof Error
            ? error.message
            : 'Đã xảy ra lỗi khi gửi lời mời.',
      });
    },
  });
}

export function useSendBulkInvitations() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (businessIds: number[]) =>
      sendBulkBusinessInvitations(businessIds),
    onSuccess: (result) => {
      toast.success('Hoàn thành gửi lời mời hàng loạt', {
        description: `Đã gửi thành công ${result.sentCount}/${result.total} doanh nghiệp.${
          result.failedCount > 0 ? ` Thất bại: ${result.failedCount}.` : ''
        }`,
      });
      void queryClient.invalidateQueries({ queryKey: BUSINESSES_QUERY_KEY });
    },
    onError: (error) => {
      toast.error('Gửi email hàng loạt thất bại', {
        description:
          error instanceof Error
            ? error.message
            : 'Đã xảy ra lỗi khi gửi lời mời.',
      });
    },
  });
}
