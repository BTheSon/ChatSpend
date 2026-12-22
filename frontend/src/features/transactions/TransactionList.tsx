import {
  Activity,
  Book,
  Briefcase,
  Car,
  Coffee,
  Gift,
  Heart,
  Home,
  LucideIcon,
  Music,
  ShoppingBag,
  Tag,
  Utensils,
  Wallet,
} from 'lucide-react';
import type { CategoryType, Transaction } from '../../types/api';
import { CATEGORY_TYPE_LABELS, formatCurrency, formatDate } from '../../utils/format';

const ICON_MAP: Record<string, LucideIcon> = {
  utensils: Utensils,
  coffee: Coffee,
  'shopping-bag': ShoppingBag,
  car: Car,
  home: Home,
  heart: Heart,
  gift: Gift,
  wallet: Wallet,
  briefcase: Briefcase,
  music: Music,
  book: Book,
  activity: Activity,
  tag: Tag,
};

interface TransactionListProps {
  transactions: Transaction[];
  onEdit: (transaction: Transaction) => void;
  onDelete: (transaction: Transaction) => void;
}

function transactionLabel(transaction: Transaction): string {
  return transaction.note || transaction.category.name;
}

/** Bảng giao dịch: ngày, loại, danh mục (icon + màu), ví, số tiền, ghi chú và thao tác. */
export function TransactionList({ transactions, onEdit, onDelete }: TransactionListProps) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Ngày</th>
            <th>Danh mục</th>
            <th>Ví</th>
            <th>Ghi chú</th>
            <th className="align-right">Số tiền</th>
            <th>Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((transaction) => {
            const Icon = ICON_MAP[transaction.category.icon] ?? Tag;
            const isIncome = transaction.type === 'income';
            return (
              <tr key={transaction.id}>
                <td className="nowrap">{formatDate(transaction.transactionDate)}</td>
                <td>
                  <div className="category-cell">
                    <span
                      className="category-icon category-icon-small"
                      style={{
                        color: transaction.category.color,
                        backgroundColor: `${transaction.category.color}1A`,
                      }}
                      aria-hidden="true"
                    >
                      <Icon size={16} />
                    </span>
                    <div>
                      <div className="cell-primary">{transaction.category.name}</div>
                      <span className={`badge badge-${transaction.type}`}>
                        {CATEGORY_TYPE_LABELS[transaction.type as CategoryType]}
                      </span>
                    </div>
                  </div>
                </td>
                <td>{transaction.wallet.name}</td>
                <td>{transaction.note || <span className="muted">—</span>}</td>
                <td
                  className={`align-right amount nowrap ${
                    isIncome ? 'amount-positive' : 'amount-negative'
                  }`}
                >
                  {isIncome ? '+' : '-'}
                  {formatCurrency(transaction.amount)}
                </td>
                <td>
                  <div className="row-actions">
                    <button
                      type="button"
                      className="btn btn-small btn-secondary"
                      aria-label={`Sửa giao dịch ${transactionLabel(transaction)} ${transaction.transactionDate}`}
                      onClick={() => onEdit(transaction)}
                    >
                      Sửa
                    </button>
                    <button
                      type="button"
                      className="btn btn-small btn-danger"
                      aria-label={`Xóa giao dịch ${transactionLabel(transaction)} ${transaction.transactionDate}`}
                      onClick={() => onDelete(transaction)}
                    >
                      Xóa
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
