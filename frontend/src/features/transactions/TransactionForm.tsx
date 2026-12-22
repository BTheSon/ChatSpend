import { FormEvent, useEffect, useMemo, useState } from 'react';
import type {
  Category,
  CategoryType,
  Transaction,
  TransactionInput,
  Wallet,
} from '../../types/api';
import { formatCurrency, todayLocalDate } from '../../utils/format';
import { transactionFormSchema, zodFieldErrors } from '../../validation/schemas';

interface TransactionFormProps {
  wallets: Wallet[];
  categories: Category[];
  initialValue: Transaction | null;
  onSubmit: (values: TransactionInput) => Promise<void> | void;
  onCancel: () => void;
  submitting?: boolean;
}

/**
 * Form thêm/sửa giao dịch Thu/Chi:
 * - Chọn loại giao dịch trước; danh sách danh mục được lọc đúng loại để hạn
 *   chế lỗi lệch loại danh mục (backend vẫn kiểm tra lại lần cuối).
 * - Số tiền được chuẩn hóa qua Zod (hỗ trợ nhập 100.000 hoặc 100000,50).
 * - Ngày giao dịch mặc định là hôm nay và không cho chọn ngày tương lai.
 */
export function TransactionForm({
  wallets,
  categories,
  initialValue,
  onSubmit,
  onCancel,
  submitting = false,
}: TransactionFormProps) {
  const [type, setType] = useState<CategoryType>(initialValue?.type ?? 'expense');
  const [walletId, setWalletId] = useState(initialValue?.wallet.id ?? wallets[0]?.id ?? '');
  const [categoryId, setCategoryId] = useState(() => {
    if (initialValue) return initialValue.category.id;
    const first = categories.find((category) => category.type === 'expense');
    return first?.id ?? '';
  });
  const [amount, setAmount] = useState(initialValue?.amount ?? '');
  const [transactionDate, setTransactionDate] = useState(
    initialValue?.transactionDate ?? todayLocalDate(),
  );
  const [note, setNote] = useState(initialValue?.note ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const today = todayLocalDate();

  // Đồng bộ lại form khi chuyển giữa tạo mới và sửa một giao dịch khác.
  useEffect(() => {
    setType(initialValue?.type ?? 'expense');
    setWalletId(initialValue?.wallet.id ?? wallets[0]?.id ?? '');
    if (initialValue) {
      setCategoryId(initialValue.category.id);
    } else {
      const first = categories.find((category) => category.type === 'expense');
      setCategoryId(first?.id ?? '');
    }
    setAmount(initialValue?.amount ?? '');
    setTransactionDate(initialValue?.transactionDate ?? todayLocalDate());
    setNote(initialValue?.note ?? '');
    setErrors({});
    // Chỉ chạy lại khi đối tượng giao dịch được sửa đổi (hoặc danh sách ví/danh mục tải xong).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialValue, wallets.length, categories.length]);

  const categoriesOfType = useMemo(
    () => categories.filter((category) => category.type === type),
    [categories, type],
  );

  const selectedWallet = wallets.find((wallet) => wallet.id === walletId);

  /** Đổi loại giao dịch: nếu danh mục đang chọn không cùng loại thì chọn lại danh mục đầu tiên phù hợp. */
  function handleTypeChange(nextType: CategoryType) {
    setType(nextType);
    const current = categories.find((category) => category.id === categoryId);
    if (!current || current.type !== nextType) {
      const first = categories.find((category) => category.type === nextType);
      setCategoryId(first?.id ?? '');
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = transactionFormSchema.safeParse({
      type,
      walletId,
      categoryId,
      amount,
      transactionDate,
      note,
    });
    if (!result.success) {
      setErrors(zodFieldErrors(result.error));
      return;
    }
    setErrors({});
    const normalizedNote = result.data.note.trim();
    await onSubmit({
      type: result.data.type,
      walletId: result.data.walletId,
      categoryId: result.data.categoryId,
      amount: result.data.amount,
      transactionDate: result.data.transactionDate,
      note: normalizedNote.length > 0 ? normalizedNote : null,
    });
  }

  return (
    <form className="card form-card" onSubmit={handleSubmit} noValidate>
      <h2>{initialValue ? 'Sửa giao dịch' : 'Thêm giao dịch mới'}</h2>

      <div className="form-grid">
        <div className="field">
          <label htmlFor="transaction-type">Loại giao dịch</label>
          <select
            id="transaction-type"
            value={type}
            onChange={(event) => handleTypeChange(event.target.value as CategoryType)}
          >
            <option value="expense">Chi</option>
            <option value="income">Thu</option>
          </select>
          {errors.type && <span className="field-error">{errors.type}</span>}
        </div>

        <div className="field">
          <label htmlFor="transaction-wallet">Ví thực hiện</label>
          <select
            id="transaction-wallet"
            value={walletId}
            onChange={(event) => setWalletId(event.target.value)}
          >
            {wallets.length === 0 && <option value="">Chưa có ví nào</option>}
            {wallets.map((wallet) => (
              <option key={wallet.id} value={wallet.id}>
                {wallet.name}
              </option>
            ))}
          </select>
          {selectedWallet && (
            <span className="field-hint">
              Số dư hiện tại: {formatCurrency(selectedWallet.currentBalance)}
            </span>
          )}
          {errors.walletId && <span className="field-error">{errors.walletId}</span>}
        </div>

        <div className="field">
          <label htmlFor="transaction-category">Danh mục</label>
          <select
            id="transaction-category"
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
          >
            {categoriesOfType.length === 0 && (
              <option value="">Chưa có danh mục loại {type === 'income' ? 'Thu' : 'Chi'}</option>
            )}
            {categoriesOfType.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          {errors.categoryId && <span className="field-error">{errors.categoryId}</span>}
        </div>

        <div className="field">
          <label htmlFor="transaction-amount">Số tiền (₫)</label>
          <input
            id="transaction-amount"
            type="text"
            inputMode="decimal"
            value={amount}
            placeholder="Ví dụ: 100000"
            onChange={(event) => setAmount(event.target.value)}
          />
          <span className="field-hint">Số dương, tối đa 2 chữ số thập phân.</span>
          {errors.amount && <span className="field-error">{errors.amount}</span>}
        </div>

        <div className="field">
          <label htmlFor="transaction-date">Ngày giao dịch</label>
          <input
            id="transaction-date"
            type="date"
            value={transactionDate}
            max={today}
            onChange={(event) => setTransactionDate(event.target.value)}
          />
          {errors.transactionDate && (
            <span className="field-error">{errors.transactionDate}</span>
          )}
        </div>

        <div className="field field-wide">
          <label htmlFor="transaction-note">Ghi chú</label>
          <input
            id="transaction-note"
            type="text"
            value={note}
            maxLength={500}
            placeholder="Ví dụ: Ăn trưa"
            onChange={(event) => setNote(event.target.value)}
          />
          {errors.note && <span className="field-error">{errors.note}</span>}
        </div>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Đang lưu...' : initialValue ? 'Lưu thay đổi' : 'Lưu giao dịch'}
        </button>
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Hủy
        </button>
      </div>
    </form>
  );
}
