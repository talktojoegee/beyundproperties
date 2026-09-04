'use client';

import { getApiClient, useAuth } from '@saas/web-auth';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

function useAuthQueryEnabled(extra = true): boolean {
  const { accessToken, hydrated } = useAuth();
  return extra && hydrated && Boolean(accessToken);
}

export type SupportTicketCategory =
  | 'billing'
  | 'technical'
  | 'account'
  | 'creative_studio'
  | 'addon'
  | 'other';

export type SupportTicketPriority = 'low' | 'normal' | 'high' | 'urgent';

export type SupportTicketStatus =
  | 'open'
  | 'awaiting_customer'
  | 'awaiting_support'
  | 'resolved'
  | 'closed';

export type SupportTicketMessage = {
  id: string;
  body: string;
  isInternalNote: boolean;
  authorType: 'admin' | 'tenant' | 'system';
  authorName: string;
  authorEmail: string | null;
  createdAt: string;
};

export type SupportTicket = {
  id: string;
  reference: string;
  tenantId: string;
  tenantName: string | null;
  tenantSlug: string | null;
  subject: string;
  category: SupportTicketCategory;
  priority: SupportTicketPriority;
  status: SupportTicketStatus;
  messageCount: number;
  requester: { membershipId: string; email: string; name: string } | null;
  assignee: { id: string; email: string; name: string } | null;
  lastMessageAt: string;
  resolvedAt: string | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
  messages: SupportTicketMessage[];
};

type PaginatedTickets = {
  data: SupportTicket[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};

export function useSupportTickets(
  params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: SupportTicketStatus | '';
    category?: SupportTicketCategory | '';
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));
  if (params.search) searchParams.set('search', params.search);
  if (params.status) searchParams.set('status', params.status);
  if (params.category) searchParams.set('category', params.category);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['support-tickets', params],
    queryFn: () =>
      getApiClient().get<PaginatedTickets>(
        `/support/tickets${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useSupportTicket(id: string | null, enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled && Boolean(id));
  return useQuery({
    queryKey: ['support-ticket', id],
    queryFn: () => getApiClient().get<SupportTicket>(`/support/tickets/${id}`),
    enabled: canFetch,
  });
}

export function useCreateSupportTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      subject: string;
      body: string;
      category: SupportTicketCategory;
      priority: SupportTicketPriority;
    }) => getApiClient().post<SupportTicket>('/support/tickets', input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['support-tickets'] });
    },
  });
}

export function useReplySupportTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { ticketId: string; body: string }) =>
      getApiClient().post<SupportTicket>(
        `/support/tickets/${input.ticketId}/messages`,
        { body: input.body },
      ),
    onSuccess: (ticket) => {
      void queryClient.invalidateQueries({ queryKey: ['support-tickets'] });
      void queryClient.invalidateQueries({
        queryKey: ['support-ticket', ticket.id],
      });
    },
  });
}
