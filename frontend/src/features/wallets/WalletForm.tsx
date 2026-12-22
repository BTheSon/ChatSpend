import { FormEvent, useEffect, useState } from 'react';
import type { Wallet, WalletInput, WalletType } from '../../types/api';
import { WALLET_TYPES, WALLET_TYPE_LABELS } from '../../utils/format';
import { walletFormSchema, zodFieldErrors } from '../../validation/schemas';

interface WalletFormProps {
  initialValue: Wallet | null;
  onSubmit: (values: WalletInput) => Promise<void> | void;
  onCancel: () => void;
  submitting?: boolean;
}

/**
 * Form thêm/sửa ví. Validate phía frontend bằng cùng quy tắc với backend
 * (tên bắt buộc 1–100 ký tự, loại ví cố định, số dư ban đầu không âm);
 * dữ liệu sau khi chuẩn hóa tiền mới được gửi lên API.
 */
export function WalletForm({ initialValue, onSubmit, onCancel, submitting = false }: WalletFormProps) {
  const [name, setName] = useState(initialValue?.name ?? '');
  const [type, setType] = useState<WalletType>(initialValue?.type ?? 'cash');
  const [initialBalance, setInitialBalance] = useState(initialValue?.initialBalance ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    setName(initialValue?.name ?? '');
    setType(initialValue?.type ?? 'cash');
    setInitialBalance(initialValue?.initialBalance ?? '');
    setErrors({});
  }, [initialValue]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = walletFormSchema.safeParse({ name, type, initialBalance });
    if (!result.success) {
      setErrors(zodFieldErrors(result.error));
      return;
    }
    setErrors({});
    await onSubmit(result.data);
  }

  return (
    <form className="card form-card" onSubmit={handleSubmit} noValidate>
      <h2>{initialValue ? 'Sửa ví' : 'Thêm ví mới'}</h2>

      <div className="form-grid">
        <div className="field">
          <label htmlFor="wallet-name">Tên ví</label>
          <input
            id="wallet-name"
            type="text"
            value={name}
            maxLength={100}
            placeholder="Ví dụ: Tiền mặt"
            onChange={(event) => setName(event.target.value)}
          />
          {errors.name && <span className="field-error">{errors.name}</span>}
        </div>

        <div className="field">
          <label htmlFor="wallet-type">Loại ví</label>
          <select
            id="wallet-type"
            value={type}
            onChange={(event) => setType(event.target.value as WalletType)}
          >
            {WALLET_TYPES.map((walletType) => (
              <option key={walletType} value={walletType}>
                {WALLET_TYPE_LABELS[walletType]}
              </option>
            ))}
          </select>
          {errors.type && <span className="field-error">{errors.type}</span>}
        </div>

        <div className="field">
          <label htmlFor="wallet-initial-balance">Số dư ban đầu (₫)</label>
          <input
            id="wallet-initial-balance"
            type="text"
            inputMode="decimal"
            value={initialBalance}
            placeholder="0"
            onChange={(event) => setInitialBalance(event.target.value)}
          />
          {errors.initialBalance && (
            <span className="field-error">{errors.initialBalance}</span>
          )}
        </div>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Đang lưu...' : initialValue ? 'Lưu thay đổi' : 'Lưu ví'}
        </button>
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Hủy
        </button>
      </div>
    </form>
  );
}
