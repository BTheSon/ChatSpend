import { apiRequest } from './client';
import type { ApiEnvelope, Category, CategoryInput, CategoryType } from '../types/api';

export async function listCategories(type?: CategoryType): Promise<Category[]> {
  const query = type ? `?type=${encodeURIComponent(type)}` : '';
  const response = await apiRequest<ApiEnvelope<Category[]>>(`/categories${query}`);
  return response.data;
}

export async function createCategory(input: CategoryInput): Promise<Category> {
  const response = await apiRequest<ApiEnvelope<Category>>('/categories', {
    method: 'POST',
    body: input,
  });
  return response.data;
}

export async function updateCategory(
  id: string,
  input: Partial<CategoryInput>,
): Promise<Category> {
  const response = await apiRequest<ApiEnvelope<Category>>(`/categories/${id}`, {
    method: 'PATCH',
    body: input,
  });
  return response.data;
}

export async function deleteCategory(id: string): Promise<void> {
  await apiRequest<void>(`/categories/${id}`, { method: 'DELETE' });
}
