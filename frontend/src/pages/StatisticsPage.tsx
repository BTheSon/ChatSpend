import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Landmark,
  Scale,
  Wallet,
} from 'lucide-react';
import { getErrorMessage } from '../api/client';
import { listCategories } from '../api/categories';
import { getStatistics } from '../api/statistics';
import { listWallets } from '../api/wallets';
import { useFinanceRefresh } from '../context/FinanceRefreshContext';
import {
  TransactionFilters,
  TransactionFilterValues,
} from '../features/transactions/TransactionFilters';
import type { Category, FinancialSummary, Wallet as WalletType } from '../types/api';
import { formatCurrency } from '../utils/format';

const EMPTY_FILTERS: TransactionFilterValues = {
  keyword: '',
  from: '',
  to: '',
  categoryId: '',
  walletId: '',
};

/**
 * Trang thống kê (US4):
 * - Bộ lọc dùng chung với trang giao dịch; tổng thu/chi/net chỉ tính trên tập
 *   giao dịch sau khi lọc.
 * - Tổng số dư ví luôn là tổng số dư hiện tại của tất cả ví, không phụ thuộc bộ lọc.
 */
export function StatisticsPage() {
  const { revision } = useFinanceRefresh();
  const [wallets, setWallets] = useState<WalletType[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [filters, setFilters] = useState<TransactionFilterValues>(EMPTY_FILTERS);
  const [summary, setSummary] = useState<FinancialSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSummary = useCallback(async (nextFilters: TransactionFilterValues) => {
    return getStatistics({
      keyword: nextFilters.keyword.trim() || undefined,
      from: nextFilters.from || undefined,
      to: nextFilters.to || undefined,
      categoryId: nextFilters.categoryId || undefined,
      walletId: nextFilters.walletId || undefined,
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    void Promise.all([listWallets(), listCategories(), loadSummary(filters)])
      .then(([walletData, categoryData, summaryData]) => {
        if (cancelled) return;
        setWallets(walletData);
        setCategories(categoryData);
        setSummary(summaryData);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [filters, loadSummary, revision]);

  function handleApplyFilters(nextFilters: TransactionFilterValues) {
    setFilters(nextFilters);
  }

  function handleResetFilters() {
    setFilters(EMPTY_FILTERS);
  }

  const netIsNegative = summary?.net.startsWith('-') ?? false;

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Thống kê tài chính</h1>
          <p className="page-subtitle">
            Xem tổng thu, tổng chi, chênh lệch và tổng số dư của tất cả ví.
          </p>
        </div>
      </header>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <TransactionFilters
        wallets={wallets}
        categories={categories}
        appliedFilters={filters}
        onApply={handleApplyFilters}
        onReset={handleResetFilters}
        disabled={loading}
        idPrefix="statistics-filter"
      />

      {loading ? (
        <p className="state-message">Đang tải thống kê...</p>
      ) : summary ? (
        <>
          <section className="summary-grid" aria-label="Tổng hợp tài chính">
            <article className="stat-card stat-card-income">
              <div className="stat-card-head">
                <span>Tổng thu</span>
                <ArrowUpCircle size={20} aria-hidden="true" />
              </div>
              <strong className="stat-value">{formatCurrency(summary.totalIncome)}</strong>
            </article>

            <article className="stat-card stat-card-expense">
              <div className="stat-card-head">
                <span>Tổng chi</span>
                <ArrowDownCircle size={20} aria-hidden="true" />
              </div>
              <strong className="stat-value">{formatCurrency(summary.totalExpense)}</strong>
            </article>

            <article className="stat-card stat-card-net">
              <div className="stat-card-head">
                <span>Chênh lệch thu chi</span>
                <Scale size={20} aria-hidden="true" />
              </div>
              <strong className={`stat-value${netIsNegative ? ' amount-negative' : ''}`}>
                {formatCurrency(summary.net)}
              </strong>
            </article>

            <article className="stat-card stat-card-wallet">
              <div className="stat-card-head">
                <span>Tổng số dư ví</span>
                <Landmark size={20} aria-hidden="true" />
              </div>
              <strong
                className={`stat-value${
                  summary.totalWalletBalance.startsWith('-') ? ' amount-negative' : ''
                }`}
              >
                {formatCurrency(summary.totalWalletBalance)}
              </strong>
              <span className="stat-card-note">Không phụ thuộc bộ lọc giao dịch</span>
            </article>
          </section>

          <section className="card statistics-detail">
            <div className="statistics-detail-row">
              <Wallet size={18} aria-hidden="true" />
              <span>
                Số giao dịch khớp bộ lọc: <strong>{summary.transactionCount}</strong>
              </span>
            </div>

            {summary.transactionCount === 0 && (
              <p className="empty-inline">
                Không có giao dịch nào khớp bộ lọc hiện tại. Các tổng thu, chi và chênh lệch
                đều bằng 0.
              </p>
            )}

            {wallets.length > 0 && (
              <div className="statistics-wallet-list">
                <h2>Số dư hiện tại từng ví</h2>
                <ul>
                  {wallets.map((wallet) => (
                    <li key={wallet.id}>
                      <span>{wallet.name}</span>
                      <strong
                        className={wallet.currentBalance.startsWith('-') ? 'amount-negative' : ''}
                      >
                        {formatCurrency(wallet.currentBalance)}
                      </strong>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
