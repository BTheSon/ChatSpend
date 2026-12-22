import { useEffect, useState } from 'react';
import { getErrorMessage } from '../../api/client';
import { listCategories } from '../../api/categories';
import { createTransaction } from '../../api/transactions';
import { listWallets } from '../../api/wallets';
import { Modal } from '../../components/ui/Modal';
import { useFinanceRefresh } from '../../context/FinanceRefreshContext';
import type { Category, TransactionInput, Wallet } from '../../types/api';
import { TransactionForm } from './TransactionForm';

interface ManualTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (message: string) => void;
}

const SUCCESS_MESSAGE = 'Đã thêm giao dịch thủ công thành công.';

/**
 * Modal nhập giao dịch thủ công dùng lại TransactionForm hiện có.
 * - Mỗi lần mở đều nạp lại ví/danh mục qua API client của đợt 001.
 * - Submit thành công: đóng modal, phát tín hiệu làm mới dữ liệu tài chính,
 *   hiển thị thông báo thành công.
 * - Lỗi validate/API: giữ modal mở và hiển thị lỗi rõ ràng; đóng/hủy không ghi dữ liệu.
 */
export function ManualTransactionModal({
  isOpen,
  onClose,
  onSuccess,
}: ManualTransactionModalProps) {
  const { notifyFinanceChanged } = useFinanceRefresh();
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    setLoading(true);
    setError(null);
    setSubmitting(false);
    setWallets([]);
    setCategories([]);

    void Promise.all([listWallets(), listCategories()])
      .then(([walletData, categoryData]) => {
        if (cancelled) return;
        setWallets(walletData);
        setCategories(categoryData);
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
  }, [isOpen]);

  /** Không cho đóng modal khi đang gửi để tránh mất trạng thái request. */
  function handleClose() {
    if (submitting) return;
    setError(null);
    onClose();
  }

  /** Tạo giao dịch thủ công qua API hiện có; chỉ đóng modal và phát tín hiệu khi thành công. */
  async function handleSubmit(values: TransactionInput) {
    setSubmitting(true);
    setError(null);
    try {
      await createTransaction(values);
      notifyFinanceChanged();
      setSubmitting(false);
      onSuccess?.(SUCCESS_MESSAGE);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
      setSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Nhập giao dịch thủ công"
      closeDisabled={submitting}
    >
      {error && (
        <div className="alert alert-error modal-alert" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <p className="state-message modal-loading">Đang tải dữ liệu ví và danh mục...</p>
      ) : !error ? (
        <TransactionForm
          wallets={wallets}
          categories={categories}
          initialValue={null}
          onSubmit={handleSubmit}
          onCancel={handleClose}
          submitting={submitting}
        />
      ) : null}
    </Modal>
  );
}
