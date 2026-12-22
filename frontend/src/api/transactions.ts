import { apiRequest } from './client';
import type {
  ApiEnvelope,
  ApiListEnvelope,
  PaginationMeta,
  Transaction,
  TransactionFilters,
  TransactionInput,
} from '../types/api';

function buildTransactionQuery(filters: TransactionFilters): string {
  const params = new URLSearchParams();
  const keyword = filters.keyword?.trim();
  if (keyword) params.set('keyword', keyword);
  if (filters.from) params.set('from', filters.from);
  if (filters.to) params.set('to', filters.to);
  if (filters.categoryId) params.set('categoryId', filters.categoryId);
  if (filters.walletId) params.set('walletId', filters.walletId);
  if (filters.page !== undefined) params.set('page', String(filters.page));
  if (filters.pageSize !== undefined) params.set('pageSize', String(filters.pageSize));
  const query = params.toString();
  return query ? `?${query}` : '';
}

export async function listTransactions(
  filters: TransactionFilters = {},
): Promise<{ data: Transaction[]; meta: PaginationMeta }> {
  const response = await apiRequest<ApiListEnvelope<Transaction>>(
    `/transactions${buildTransactionQuery(filters)}`,
  );
  return {
    data: response.data,
    meta: response.meta ?? { page: 1, pageSize: 20, total: response.data.length },
  };
}

export async function createTransaction(input: TransactionInput): Promise<Transaction> {
  const response = await apiRequest<ApiEnvelope<Transaction>>('/transactions', {
    method: 'POST',
    body: input,
  });
  return response.data;
}

export async function updateTransaction(
  id: string,
  input: Partial<TransactionInput>,
): Promise<Transaction> {
  const response = await apiRequest<ApiEnvelope<Transaction>>(`/transactions/${id}`, {
    method: 'PATCH',
    body: input,
  });
  return response.data;
}

export async function deleteTransaction(id: string): Promise<void> {
  await apiRequest<void>(`/transactions/${id}`, { method: 'DELETE' });
}
