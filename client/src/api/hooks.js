import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { today } from '../utils/dates.js';
import { api } from './client.js';

export const SESSION_KEY = ['session'];

// ---- Session
export function useSession() {
  return useQuery({
    queryKey: SESSION_KEY,
    queryFn: async () => {
      try {
        return (await api('/auth/me')).user;
      } catch (error) {
        if (error.status === 401) return null; // signed out is a normal state here
        throw error;
      }
    },
    staleTime: Infinity,
  });
}

export const useUser = () => useSession().data;

export function useSignIn(mode) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body) => api(`/auth/${mode}`, { method: 'POST', body }),
    onSuccess: ({ user }) => queryClient.setQueryData(SESSION_KEY, user),
  });
}

export function useSignOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api('/auth/logout', { method: 'POST' }),
    onSuccess: () => {
      // Remove everything, so the next user of this browser never sees old data.
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== SESSION_KEY[0] });
      queryClient.setQueryData(SESSION_KEY, null);
    },
  });
}

// ---- Reading
export const useCategories = () =>
  useQuery({
    queryKey: ['categories'],
    queryFn: () => api('/categories'),
    select: (data) => data.categories,
  });

export const useTransactions = (params) =>
  useQuery({
    queryKey: ['transactions', params],
    queryFn: () => api('/transactions', { params }),
    placeholderData: keepPreviousData, // keeps the table in place while the next page loads
  });

export const useBudget = (month) =>
  useQuery({
    queryKey: ['budget', month, today()],
    queryFn: () => api(`/budgets/${month}`, { params: { today: today() } }),
  });

export const useSummary = (month) =>
  useQuery({
    queryKey: ['summary', month, today()],
    queryFn: () => api('/analytics/summary', { params: { month, today: today() } }),
  });

export const useTrends = (range) =>
  useQuery({
    queryKey: ['trends', range, today()],
    queryFn: () => api('/analytics/trends', { params: { range, today: today() } }),
    placeholderData: keepPreviousData,
  });

export const useReport = (from, to) =>
  useQuery({
    queryKey: ['report', from, to],
    queryFn: () => api('/reports', { params: { from, to } }),
    placeholderData: keepPreviousData,
  });

// ---- Writing
/**
 * One transaction can change the dashboard, the budget, the trends and the reports.
 * Refreshing all active queries after a change is simpler than tracking which ones.
 */
export function useChange(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => queryClient.invalidateQueries() });
}

export const useSaveTransaction = () =>
  useChange(({ id, ...body }) =>
    id ? api(`/transactions/${id}`, { method: 'PATCH', body }) : api('/transactions', { method: 'POST', body }),
  );
export const useDeleteTransaction = () => useChange((id) => api(`/transactions/${id}`, { method: 'DELETE' }));

export const useSaveCategory = () =>
  useChange(({ id, ...body }) =>
    id ? api(`/categories/${id}`, { method: 'PATCH', body }) : api('/categories', { method: 'POST', body }),
  );
export const useDeleteCategory = () => useChange((id) => api(`/categories/${id}`, { method: 'DELETE' }));

const budgetParams = () => ({ today: today() });
export const useSaveBudget = (month) =>
  useChange((allocations) =>
    api(`/budgets/${month}`, { method: 'PUT', params: budgetParams(), body: { allocations } }),
  );
export const useCopyBudget = (month) =>
  useChange(() => api(`/budgets/${month}/copy-previous`, { method: 'POST', params: budgetParams() }));
export const useMoveBudget = (month) =>
  useChange((body) => api(`/budgets/${month}/transfer`, { method: 'POST', params: budgetParams(), body }));

export const useSaveProfile = () => useChange((body) => api('/auth/me', { method: 'PATCH', body }));

/** Only calculates, changes nothing on the server. */
export const useAffordCheck = () =>
  useMutation({
    mutationFn: (body) => api('/insights/afford', { method: 'POST', body: { ...body, today: today() } }),
  });
