import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { getErrorMessage } from '../api/client';
import { listCategories } from '../api/categories';
import {
  createTransaction,
  deleteTransaction,
  listTransactions,
  updateTransaction,
} from '../api/transactions';
import { listWallets } from '../api/wallets';
import { useFinanceRefresh } from '../context/FinanceRefreshContext';
import {
  TransactionFilters,
  TransactionFilterValues,
} from '../features/transactions/TransactionFilters';
import { TransactionForm } from '../features/transactions/TransactionForm';
import { TransactionList } from '../features/transactions/TransactionList';
import type {
  Category,
  PaginationMeta,
  Transaction,
  TransactionInput,
  Wallet,
} from '../types/api';
import { formatCurrency } from '../utils/format';

const EMPTY_FILTERS: TransactionFilterValues = {
  keyword: '',
  from: '',
  to: '',
  categoryId: '',
  walletId: '',
};

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

function hasActiveFilters(filters: TransactionFilterValues): boolean {
  return Boolean(
    filters.keyword.trim() ||
      filters.from ||
      filters.to ||
      filters.categoryId ||
      filters.walletId,
  );
}

/**
 * Trang giao dịch (US3 + US4):
 * 1. Tải ví, danh mục và danh sách giao dịch theo bộ lọc + trang hiện tại.
 * 2. Mỗi thao tác thêm/sửa/xóa gọi REST API rồi tải lại cả giao dịch và ví để
 *    số dư hiển thị luôn khớp với số dư dẫn xuất từ backend.
 * 3. Tìm kiếm/lọc kết hợp nhiều điều kiện (AND), phân trang và trạng thái rỗng.
 */
export function TransactionsPage() {
  const { revision } = useFinanceRefresh();
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, pageSize: 20, total: 0 });
  const [filters, setFilters] = useState<TransactionFilterValues>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formVisible, setFormVisible] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Bộ đếm request để bỏ qua phản hồi cũ khi người dùng đổi bộ lọc/trang liên tục.
  const transactionRequestRef = useRef(0);

  const loadReferenceData = useCallback(async () => {
    const [walletData, categoryData] = await Promise.all([listWallets(), listCategories()]);
    setWallets(walletData);
    setCategories(categoryData);
  }, []);

  const loadTransactions = useCallback(
    async (
      nextFilters: TransactionFilterValues,
      nextPage: number,
      nextPageSize: number,
    ): Promise<Transaction[]> => {
      const requestId = ++transactionRequestRef.current;
      const result = await listTransactions({
        keyword: nextFilters.keyword.trim() || undefined,
        from: nextFilters.from || undefined,
        to: nextFilters.to || undefined,
        categoryId: nextFilters.categoryId || undefined,
        walletId: nextFilters.walletId || undefined,
        page: nextPage,
        pageSize: nextPageSize,
      });
      if (requestId === transactionRequestRef.current) {
        setTransactions(result.data);
        setMeta(result.meta);
      }
      return result.data;
    },
    [],
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void Promise.all([loadReferenceData(), loadTransactions(filters, page, pageSize)])
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [filters, page, pageSize, loadReferenceData, loadTransactions, revision]);

  function openCreateForm() {
    setEditingTransaction(null);
    setFormVisible(true);
    setError(null);
  }

  function openEditForm(transaction: Transaction) {
    setEditingTransaction(transaction);
    setFormVisible(true);
    setError(null);
  }

  function closeForm() {
    setEditingTransaction(null);
    setFormVisible(false);
  }

  /** Tải lại dữ liệu tham chiếu (ví để cập nhật số dư) và danh sách giao dịch. */
  async function refreshAfterMutation() {
    await Promise.all([loadReferenceData(), loadTransactions(filters, page, pageSize)]);
  }

  async function handleSubmit(values: TransactionInput) {
    setSubmitting(true);
    setError(null);
    try {
      if (editingTransaction) {
        await updateTransaction(editingTransaction.id, values);
      } else {
        await createTransaction(values);
      }
      closeForm();
      // Khi thêm mới ở trang > 1, quay về trang 1 để thấy giao dịch mới nhất.
      if (!editingTransaction && page !== 1) {
        setPage(1);
        await loadReferenceData();
      } else {
        await refreshAfterMutation();
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(transaction: Transaction) {
    setError(null);
    try {
      await deleteTransaction(transaction.id);
      if (editingTransaction?.id === transaction.id) {
        closeForm();
      }
      await loadReferenceData();
      if (transactions.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        await loadTransactions(filters, page, pageSize);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  function handleApplyFilters(nextFilters: TransactionFilterValues) {
    setFilters(nextFilters);
    setPage(1);
  }

  function handleResetFilters() {
    setFilters(EMPTY_FILTERS);
    setPage(1);
  }

  function handlePageSizeChange(nextPageSize: number) {
    setPageSize(nextPageSize);
    setPage(1);
  }

  const totalWalletBalance = useMemo(
    () =>
      wallets
        .reduce((sum, wallet) => sum + Number(wallet.currentBalance), 0)
        .toFixed(2),
    [wallets],
  );

  const totalPages = Math.max(1, Math.ceil(meta.total / meta.pageSize));
  const rangeStart = meta.total === 0 ? 0 : (meta.page - 1) * meta.pageSize + 1;
  const rangeEnd = Math.min(meta.page * meta.pageSize, meta.total);
  const filtered = hasActiveFilters(filters);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Quản lý giao dịch</h1>
          <p className="page-subtitle">
            Ghi nhận khoản thu chi; số dư ví tự động cập nhật sau mỗi thao tác.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreateForm}>
          <Plus size={18} aria-hidden="true" />
          Thêm giao dịch
        </button>
      </header>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {wallets.length > 0 && (
        <section className="wallet-balance-strip" aria-label="Số dư hiện tại các ví">
          <div className="summary-inline">
            <span>Tổng số dư ví</span>
            <strong>{formatCurrency(totalWalletBalance)}</strong>
          </div>
          <ul className="wallet-balance-list">
            {wallets.map((wallet) => (
              <li key={wallet.id} data-testid={`wallet-balance-${wallet.id}`}>
                <span>{wallet.name}</span>
                <strong
                  className={wallet.currentBalance.startsWith('-') ? 'amount-negative' : ''}
                >
                  {formatCurrency(wallet.currentBalance)}
                </strong>
              </li>
            ))}
          </ul>
        </section>
      )}

      {formVisible && (
        <TransactionForm
          wallets={wallets}
          categories={categories}
          initialValue={editingTransaction}
          onSubmit={handleSubmit}
          onCancel={closeForm}
          submitting={submitting}
        />
      )}

      <TransactionFilters
        wallets={wallets}
        categories={categories}
        appliedFilters={filters}
        onApply={handleApplyFilters}
        onReset={handleResetFilters}
        disabled={loading}
      />

      {loading ? (
        <p className="state-message">Đang tải giao dịch...</p>
      ) : transactions.length === 0 ? (
        <div className="empty-state">
          {filtered ? (
            <p>Không có giao dịch nào khớp bộ lọc hiện tại.</p>
          ) : (
            <>
              <p>Chưa có giao dịch nào. Hãy ghi nhận giao dịch đầu tiên.</p>
              <button type="button" className="btn btn-primary" onClick={openCreateForm}>
                Thêm giao dịch đầu tiên
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="card">
          <TransactionList
            transactions={transactions}
            onEdit={openEditForm}
            onDelete={handleDelete}
          />
        </div>
      )}

      <div className="pagination-bar">
        <div className="pagination-info">
          {meta.total === 0
            ? '0 giao dịch'
            : `Hiển thị ${rangeStart}–${rangeEnd} / ${meta.total} giao dịch`}
        </div>
        <div className="pagination-controls">
          <label htmlFor="transactions-page-size" className="pagination-size">
            Số dòng mỗi trang
            <select
              id="transactions-page-size"
              value={pageSize}
              onChange={(event) => handlePageSizeChange(Number(event.target.value))}
            >
              {PAGE_SIZE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="btn btn-small btn-secondary"
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={loading || page <= 1}
            aria-label="Trang trước"
          >
            <ChevronLeft size={16} aria-hidden="true" />
            Trang trước
          </button>
          <span className="pagination-current" aria-current="page">
            Trang {page} / {totalPages}
          </span>
          <button
            type="button"
            className="btn btn-small btn-secondary"
            onClick={() => setPage((current) => current + 1)}
            disabled={loading || page >= totalPages}
            aria-label="Trang sau"
          >
            Trang sau
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
