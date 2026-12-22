import { query } from '../db/pool';
import { formatMoney } from '../utils/money';
import { FinancialSummary, TransactionFilters } from '../types/domain';
import { buildTransactionFilter } from './transaction.service';

interface SummaryRow {
  total_income: string;
  total_expense: string;
  net: string;
  transaction_count: number;
}

/**
 * Tổng hợp tài chính:
 * - Tổng thu/chi/net/count tính trên tập giao dịch sau khi áp dụng bộ lọc.
 * - totalWalletBalance luôn là tổng số dư hiện tại của TẤT CẢ ví, không phụ
 *   thuộc bộ lọc giao dịch (FR-023 và Assumptions).
 * Mọi phép cộng/trừ tiền thực hiện trong SQL NUMERIC để giữ chính xác.
 */
export async function getStatistics(filters: TransactionFilters): Promise<FinancialSummary> {
  const { whereSql, params } = buildTransactionFilter(filters);

  const summarySql = `
    SELECT
      COALESCE(SUM(CASE WHEN t.type = 'income' THEN t.amount ELSE 0 END), 0)::numeric(15,2)::text AS total_income,
      COALESCE(SUM(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END), 0)::numeric(15,2)::text AS total_expense,
      (
        COALESCE(SUM(CASE WHEN t.type = 'income' THEN t.amount ELSE 0 END), 0)
        - COALESCE(SUM(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END), 0)
      )::numeric(15,2)::text AS net,
      COUNT(*)::int AS transaction_count
    FROM transactions t
    JOIN wallets w ON w.id = t.wallet_id
    JOIN categories c ON c.id = t.category_id
    ${whereSql}
  `;

  const walletBalanceSql = `
    WITH balances AS (
      SELECT
        w.initial_balance
        + COALESCE(SUM(CASE WHEN t.type = 'income' THEN t.amount ELSE 0 END), 0)
        - COALESCE(SUM(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END), 0) AS balance
      FROM wallets w
      LEFT JOIN transactions t ON t.wallet_id = w.id
      GROUP BY w.id
    )
    SELECT COALESCE(SUM(balance), 0)::numeric(15,2)::text AS total_wallet_balance
    FROM balances
  `;

  const [summaryResult, balanceResult] = await Promise.all([
    query<SummaryRow>(summarySql, params),
    query<{ total_wallet_balance: string }>(walletBalanceSql),
  ]);

  const summary = summaryResult.rows[0];
  return {
    totalIncome: formatMoney(summary.total_income),
    totalExpense: formatMoney(summary.total_expense),
    net: formatMoney(summary.net),
    totalWalletBalance: formatMoney(balanceResult.rows[0]?.total_wallet_balance),
    transactionCount: summary.transaction_count,
  };
}
