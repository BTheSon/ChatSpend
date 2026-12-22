import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { getErrorMessage } from '../api/client';
import {
  createWallet,
  deleteWallet,
  listWallets,
  updateWallet,
} from '../api/wallets';
import { useFinanceRefresh } from '../context/FinanceRefreshContext';
import { WalletForm } from '../features/wallets/WalletForm';
import { WalletList } from '../features/wallets/WalletList';
import type { Wallet, WalletInput } from '../types/api';
import { formatCurrency } from '../utils/format';

/**
 * Trang quản lý ví (US1):
 * tải danh sách → thêm/sửa/xóa qua API → tải lại danh sách để số dư hiện tại
 * luôn phản ánh dữ liệu mới nhất từ backend.
 */
export function WalletsPage() {
  const { revision } = useFinanceRefresh();
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formVisible, setFormVisible] = useState(false);
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadWallets = useCallback(async () => {
    try {
      const data = await listWallets();
      setWallets(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWallets();
  }, [loadWallets, revision]);

  function openCreateForm() {
    setEditingWallet(null);
    setFormVisible(true);
    setError(null);
  }

  function openEditForm(wallet: Wallet) {
    setEditingWallet(wallet);
    setFormVisible(true);
    setError(null);
  }

  function closeForm() {
    setEditingWallet(null);
    setFormVisible(false);
  }

  async function handleSubmit(values: WalletInput) {
    setSubmitting(true);
    setError(null);
    try {
      if (editingWallet) {
        await updateWallet(editingWallet.id, values);
      } else {
        await createWallet(values);
      }
      closeForm();
      await loadWallets();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(wallet: Wallet) {
    setError(null);
    try {
      await deleteWallet(wallet.id);
      if (editingWallet?.id === wallet.id) {
        closeForm();
      }
      await loadWallets();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  const totalBalance = useMemo(
    () =>
      wallets
        .reduce((sum, wallet) => sum + Number(wallet.currentBalance), 0)
        .toFixed(2),
    [wallets],
  );

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Quản lý ví tiền</h1>
          <p className="page-subtitle">
            Theo dõi số dư ban đầu và số dư hiện tại của từng nguồn tiền.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreateForm}>
          <Plus size={18} aria-hidden="true" />
          Thêm ví
        </button>
      </header>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {!loading && wallets.length > 0 && (
        <div className="summary-inline">
          <span>Tổng số dư hiện tại</span>
          <strong>{formatCurrency(totalBalance)}</strong>
        </div>
      )}

      {formVisible && (
        <WalletForm
          initialValue={editingWallet}
          onSubmit={handleSubmit}
          onCancel={closeForm}
          submitting={submitting}
        />
      )}

      {loading ? (
        <p className="state-message">Đang tải danh sách ví...</p>
      ) : wallets.length === 0 && !error ? (
        <div className="empty-state">
          <p>Chưa có ví nào. Hãy tạo ví đầu tiên để bắt đầu quản lý tài chính.</p>
          <button type="button" className="btn btn-primary" onClick={openCreateForm}>
            Tạo ví đầu tiên
          </button>
        </div>
      ) : wallets.length > 0 ? (
        <div className="card">
          <WalletList wallets={wallets} onEdit={openEditForm} onDelete={handleDelete} />
        </div>
      ) : null}
    </div>
  );
}
