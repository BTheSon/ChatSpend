import { apiRequest } from './client';
import type { ApiEnvelope, Wallet, WalletInput } from '../types/api';

export async function listWallets(): Promise<Wallet[]> {
  const response = await apiRequest<ApiEnvelope<Wallet[]>>('/wallets');
  return response.data;
}

export async function getWallet(id: string): Promise<Wallet> {
  const response = await apiRequest<ApiEnvelope<Wallet>>(`/wallets/${id}`);
  return response.data;
}

export async function createWallet(input: WalletInput): Promise<Wallet> {
  const response = await apiRequest<ApiEnvelope<Wallet>>('/wallets', {
    method: 'POST',
    body: input,
  });
  return response.data;
}

export async function updateWallet(id: string, input: Partial<WalletInput>): Promise<Wallet> {
  const response = await apiRequest<ApiEnvelope<Wallet>>(`/wallets/${id}`, {
    method: 'PATCH',
    body: input,
  });
  return response.data;
}

export async function deleteWallet(id: string): Promise<void> {
  await apiRequest<void>(`/wallets/${id}`, { method: 'DELETE' });
}
