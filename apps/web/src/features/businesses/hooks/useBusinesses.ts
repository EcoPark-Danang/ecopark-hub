'use client';

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { toast } from 'sonner';

import { INVITATION_EXPIRY_HOURS } from '@/config/invitation';
import { toUserError } from '@/lib/api/error-presentation';

import {
  type FetchBusinessesParams,
  createBusiness,
  deleteBusiness,
  fetchBusinesses,
  sendBulkBusinessInvitations,
  sendBusinessInvitation,
  updateBusiness,
} from '../api/businesses.api';
import { BUSINESS_MESSAGES } from '../messages';
import type { CreateBusinessInput, UpdateBusinessInput } from '../schemas';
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
      toast.success(BUSINESS_MESSAGES.toast.createSuccess, {
        description: BUSINESS_MESSAGES.describeCreated(data.name),
      });
      void queryClient.invalidateQueries({ queryKey: BUSINESSES_QUERY_KEY });
    },
    onError: (error) => {
      toast.error(BUSINESS_MESSAGES.toast.createError, {
        description: toUserError(error, 'form').message,
      });
    },
  });
}

export function useUpdateBusiness() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpdateBusinessInput }) =>
      updateBusiness(id, input),
    onSuccess: () => {
      toast.success(BUSINESS_MESSAGES.toast.updateSuccess);
      void queryClient.invalidateQueries({ queryKey: BUSINESSES_QUERY_KEY });
    },
    onError: (error) => {
      toast.error(BUSINESS_MESSAGES.toast.updateError, {
        description: toUserError(error, 'form').message,
      });
    },
  });
}

export function useDeleteBusiness() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => deleteBusiness(id),
    onSuccess: () => {
      toast.success(BUSINESS_MESSAGES.toast.deleteSuccess);
      void queryClient.invalidateQueries({ queryKey: BUSINESSES_QUERY_KEY });
    },
    onError: (error) => {
      toast.error(BUSINESS_MESSAGES.toast.deleteError, {
        description: toUserError(error, 'form').message,
      });
    },
  });
}

export function useSendInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    // The invitation is sent to the stored business email, so a new email has
    // to be saved before the invitation is requested: the calls run in order.
    mutationFn: async ({
      business,
      email,
    }: {
      business: Business;
      email?: string;
    }) => {
      if (email && email !== business.email) {
        await updateBusiness(business.id, { email });
      }
      return sendBusinessInvitation(business.id);
    },
    onSuccess: (_, { business, email }) => {
      toast.success(BUSINESS_MESSAGES.toast.invitationSuccess, {
        description: BUSINESS_MESSAGES.describeInvitationSent(
          INVITATION_EXPIRY_HOURS,
          email ?? business.email ?? business.name,
        ),
      });
    },
    onError: (error) => {
      toast.error(BUSINESS_MESSAGES.toast.invitationError, {
        description: toUserError(error, 'form').message,
      });
    },
    // The email may have been saved even when the invitation then failed.
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: BUSINESSES_QUERY_KEY });
    },
  });
}

export function useSendBulkInvitations() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (businessIds: number[]) =>
      sendBulkBusinessInvitations(businessIds),
    onSuccess: (result) => {
      toast.success(BUSINESS_MESSAGES.toast.bulkInvitationSuccess, {
        description: BUSINESS_MESSAGES.describeBulkInvitation(
          result.sentCount,
          result.total,
          result.failedCount,
        ),
      });
      void queryClient.invalidateQueries({ queryKey: BUSINESSES_QUERY_KEY });
    },
    onError: (error) => {
      toast.error(BUSINESS_MESSAGES.toast.bulkInvitationError, {
        description: toUserError(error, 'form').message,
      });
    },
  });
}
