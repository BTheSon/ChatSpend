import { apiRequest } from './client';
import type { ApiEnvelope, FinancialSummary, StatisticsFilters } from '../types/api';

function buildStatisticsQuery(filters: StatisticsFilters): string {
  const params = new URLSearchParams();
  const keyword = filters.keyword?.trim();
  if (keyword) params.set('keyword', keyword);
  if (filters.from) params.set('from', filters.from);
  if (filters.to) params.set('to', filters.to);
  if (filters.categoryId) params.set('categoryId', filters.categoryId);
  if (filters.walletId) params.set('walletId', filters.walletId);
  const query = params.toString();
  return query ? `?${query}` : '';
}

export async function getStatistics(filters: StatisticsFilters = {}): Promise<FinancialSummary> {
  const response = await apiRequest<ApiEnvelope<FinancialSummary>>(
    `/statistics${buildStatisticsQuery(filters)}`,
  );
  return response.data;
}
