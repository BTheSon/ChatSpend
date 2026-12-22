import request from 'supertest';
import { createApp } from '../../src/app';
import { Category, CategoryType, Transaction, Wallet, WalletType } from '../../src/types/domain';

export const app = createApp();
export const api = () => request(app);

let fixtureCounter = 0;

interface SeedWalletOverrides {
  name?: string;
  type?: WalletType;
  initialBalance?: string;
}

/** Tạo ví qua REST API để test tích hợp đi đúng luồng HTTP → Service → DB. */
export async function seedWallet(overrides: SeedWalletOverrides = {}): Promise<Wallet> {
  fixtureCounter += 1;
  const response = await api()
    .post('/api/wallets')
    .send({
      name: `Ví mẫu ${fixtureCounter}`,
      type: 'cash',
      initialBalance: '1000000.00',
      ...overrides,
    });
  if (response.status !== 201) {
    throw new Error(`seedWallet thất bại (${response.status}): ${JSON.stringify(response.body)}`);
  }
  return response.body.data as Wallet;
}

interface SeedCategoryOverrides {
  name?: string;
  type?: CategoryType;
  icon?: string;
  color?: string;
}

export async function seedCategory(overrides: SeedCategoryOverrides = {}): Promise<Category> {
  fixtureCounter += 1;
  const response = await api()
    .post('/api/categories')
    .send({
      name: `Danh mục mẫu ${fixtureCounter}`,
      type: 'expense',
      icon: 'utensils',
      color: '#F97316',
      ...overrides,
    });
  if (response.status !== 201) {
    throw new Error(`seedCategory thất bại (${response.status}): ${JSON.stringify(response.body)}`);
  }
  return response.body.data as Category;
}

interface SeedTransactionOverrides {
  walletId?: string;
  categoryId?: string;
  type?: CategoryType;
  amount?: string;
  transactionDate?: string;
  note?: string | null;
}

export async function seedTransaction(
  overrides: SeedTransactionOverrides = {},
): Promise<Transaction> {
  const type = overrides.type ?? 'expense';
  const walletId = overrides.walletId ?? (await seedWallet()).id;
  const categoryId =
    overrides.categoryId ?? (await seedCategory({ type })).id;
  const body: Record<string, unknown> = {
    walletId,
    categoryId,
    type,
    amount: overrides.amount ?? '100000.00',
    transactionDate: overrides.transactionDate ?? '2025-12-20',
  };
  if (overrides.note !== undefined) {
    body.note = overrides.note;
  }

  const response = await api().post('/api/transactions').send(body);
  if (response.status !== 201) {
    throw new Error(
      `seedTransaction thất bại (${response.status}): ${JSON.stringify(response.body)}`,
    );
  }
  return response.body.data as Transaction;
}
