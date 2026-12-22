import { FormEvent, useEffect, useState } from 'react';
import { Filter, RotateCcw } from 'lucide-react';
import type { Category, Wallet } from '../../types/api';

export interface TransactionFilterValues {
  keyword: string;
  from: string;
  to: string;
  categoryId: string;
  walletId: string;
}

interface TransactionFiltersProps {
  wallets: Wallet[];
  categories: Category[];
  appliedFilters?: TransactionFilterValues;
  onApply: (filters: TransactionFilterValues) => void;
  onReset: () => void;
  disabled?: boolean;
  idPrefix?: string;
}

const EMPTY_FILTERS: TransactionFilterValues = {
  keyword: '',
  from: '',
  to: '',
  categoryId: '',
  walletId: '',
};

function isValidLocalDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
  );
}

/**
 * Bộ điều khiển tìm kiếm/lọc dùng chung cho trang Giao dịch và Thống kê:
 * từ khóa, khoảng ngày, danh mục, ví. Chặn khoảng ngày ngược và ngày không hợp lệ
 * ngay trên form; mọi bộ lọc kết hợp bằng AND ở backend.
 */
export function TransactionFilters({
  wallets,
  categories,
  appliedFilters = EMPTY_FILTERS,
  onApply,
  onReset,
  disabled = false,
  idPrefix = 'transaction-filter',
}: TransactionFiltersProps) {
  const [keyword, setKeyword] = useState(appliedFilters.keyword);
  const [from, setFrom] = useState(appliedFilters.from);
  const [to, setTo] = useState(appliedFilters.to);
  const [categoryId, setCategoryId] = useState(appliedFilters.categoryId);
  const [walletId, setWalletId] = useState(appliedFilters.walletId);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setKeyword(appliedFilters.keyword);
    setFrom(appliedFilters.from);
    setTo(appliedFilters.to);
    setCategoryId(appliedFilters.categoryId);
    setWalletId(appliedFilters.walletId);
    setError(null);
  }, [appliedFilters]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (from && !isValidLocalDate(from)) {
      setError('Ngày bắt đầu không hợp lệ');
      return;
    }
    if (to && !isValidLocalDate(to)) {
      setError('Ngày kết thúc không hợp lệ');
      return;
    }
    if (from && to && from > to) {
      setError('Ngày bắt đầu không được sau ngày kết thúc');
      return;
    }
    setError(null);
    onApply({ keyword, from, to, categoryId, walletId });
  }

  function handleReset() {
    setKeyword('');
    setFrom('');
    setTo('');
    setCategoryId('');
    setWalletId('');
    setError(null);
    onReset();
  }

  return (
    <form className="card filter-card" onSubmit={handleSubmit} noValidate>
      <div className="filter-grid">
        <div className="field field-wide">
          <label htmlFor={`${idPrefix}-keyword`}>Từ khóa</label>
          <input
            id={`${idPrefix}-keyword`}
            type="search"
            value={keyword}
            maxLength={200}
            placeholder="Tìm theo ghi chú, tên danh mục hoặc tên ví"
            onChange={(event) => setKeyword(event.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor={`${idPrefix}-from`}>Từ ngày</label>
          <input
            id={`${idPrefix}-from`}
            type="date"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor={`${idPrefix}-to`}>Đến ngày</label>
          <input
            id={`${idPrefix}-to`}
            type="date"
            value={to}
            onChange={(event) => setTo(event.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor={`${idPrefix}-category`}>Danh mục</label>
          <select
            id={`${idPrefix}-category`}
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
          >
            <option value="">Tất cả danh mục</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name} ({category.type === 'income' ? 'Thu' : 'Chi'})
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor={`${idPrefix}-wallet`}>Ví</label>
          <select
            id={`${idPrefix}-wallet`}
            value={walletId}
            onChange={(event) => setWalletId(event.target.value)}
          >
            <option value="">Tất cả ví</option>
            {wallets.map((wallet) => (
              <option key={wallet.id} value={wallet.id}>
                {wallet.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <p className="field-error filter-error" role="alert">
          {error}
        </p>
      )}

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={disabled}>
          <Filter size={16} aria-hidden="true" />
          Áp dụng bộ lọc
        </button>
        <button type="button" className="btn btn-secondary" onClick={handleReset} disabled={disabled}>
          <RotateCcw size={16} aria-hidden="true" />
          Xóa bộ lọc
        </button>
      </div>
    </form>
  );
}
