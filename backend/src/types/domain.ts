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

export interface WalletCreateInput {
  name: string;
  type: WalletType;
  initialBalance: string;
}

export interface WalletUpdateInput {
  name?: string;
  type?: WalletType;
  initialBalance?: string;
}

export interface CategoryCreateInput {
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
}

export interface CategoryUpdateInput {
  name?: string;
  type?: CategoryType;
  icon?: string;
  color?: string;
}

export interface TransactionFilters {
  keyword?: string;
  from?: string;
  to?: string;
  categoryId?: string;
  walletId?: string;
}

export interface TransactionListQuery extends TransactionFilters {
  page: number;
  pageSize: number;
}

export interface TransactionCreateInput {
  walletId: string;
  categoryId: string;
  type: CategoryType;
  amount: string;
  transactionDate: string;
  note?: string | null;
}

export interface TransactionUpdateInput {
  walletId?: string;
  categoryId?: string;
  type?: CategoryType;
  amount?: string;
  transactionDate?: string;
  note?: string | null;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
}

export interface PaginatedTransactions {
  items: Transaction[];
  meta: PaginationMeta;
}

export interface FinancialSummary {
  totalIncome: string;
  totalExpense: string;
  net: string;
  totalWalletBalance: string;
  transactionCount: number;
}
