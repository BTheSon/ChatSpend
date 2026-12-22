export type WalletType = 'cash' | 'bank' | 'e_wallet' | 'other';
export type CategoryType = 'income' | 'expense';

export interface Wallet {
  id: string;
  name: string;
  type: WalletType;
  initialBalance: string;
  currentBalance: string;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface WalletRef {
  id: string;
  name: string;
  type: WalletType;
}

export interface CategoryRef {
  id: string;
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
}

export interface Transaction {
  id: string;
  wallet: WalletRef;
  category: CategoryRef;
  type: CategoryType;
  amount: string;
  transactionDate: string;
  note: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
}

export interface FinancialSummary {
  totalIncome: string;
  totalExpense: string;
  net: string;
  totalWalletBalance: string;
  transactionCount: number;
}

export interface ApiEnvelope<T> {
  data: T;
}

export interface ApiListEnvelope<T> {
  data: T[];
  meta?: PaginationMeta;
}

export interface ApiErrorDetail {
  field: string;
  message: string;
}

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[];
  };
}

export interface WalletInput {
  name: string;
  type: WalletType;
  initialBalance: string;
}

export interface CategoryInput {
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
}

export interface TransactionInput {
  walletId: string;
  categoryId: string;
  type: CategoryType;
  amount: string;
  transactionDate: string;
  note: string | null;
}

export interface TransactionFilters {
  keyword?: string;
  from?: string;
  to?: string;
  categoryId?: string;
  walletId?: string;
  page?: number;
  pageSize?: number;
}

export interface StatisticsFilters {
  keyword?: string;
  from?: string;
  to?: string;
  categoryId?: string;
  walletId?: string;
}
