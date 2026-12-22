import type { CategoryType, WalletType } from '../types/api';

export const WALLET_TYPE_LABELS: Record<WalletType, string> = {
  cash: 'Tiền mặt',
  bank: 'Tài khoản ngân hàng',
  e_wallet: 'Ví điện tử',
  other: 'Khác',
};

export const WALLET_TYPES: WalletType[] = ['cash', 'bank', 'e_wallet', 'other'];

export const CATEGORY_TYPE_LABELS: Record<CategoryType, string> = {
  income: 'Thu',
  expense: 'Chi',
};

export const CATEGORY_ICON_OPTIONS = [
  'utensils',
  'coffee',
  'shopping-bag',
  'car',
  'home',
  'heart',
  'gift',
  'wallet',
  'briefcase',
  'music',
  'book',
  'activity',
  'tag',
] as const;

/** Hiển thị số tiền dạng chuỗi thập phân từ API thành tiền VND dễ đọc. */
export function formatCurrency(value: string): string {
  const numberValue = Number(value);
  if (Number.isNaN(numberValue)) return value;
  return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(numberValue)} ₫`;
}

/** Đổi ngày ISO YYYY-MM-DD sang DD/MM/YYYY để hiển thị. */
export function formatDate(value: string): string {
  const parts = value.split('-');
  if (parts.length !== 3) return value;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function todayLocalDate(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Chuẩn hóa ô nhập tiền của người dùng:
 * - "1.000.000" (dấu chấm phân cách hàng nghìn) → "1000000"
 * - "100000,50" (dấu phẩy thập phân) → "100000.50"
 * - "100000.50" giữ nguyên.
 * Backend vẫn là nơi validate cuối cùng theo regex chuỗi thập phân.
 */
export function normalizeMoneyInput(raw: string): string {
  let value = raw.trim().replace(/\s+/g, '');
  if (/^\d{1,3}(\.\d{3})+$/.test(value)) {
    value = value.replace(/\./g, '');
  } else if (value.includes(',') && !value.includes('.')) {
    value = value.replace(',', '.');
  }
  return value;
}
