import type { Wallet } from '../../types/api';
import { formatCurrency, WALLET_TYPE_LABELS } from '../../utils/format';

interface WalletListProps {
  wallets: Wallet[];
  onEdit: (wallet: Wallet) => void;
  onDelete: (wallet: Wallet) => void;
}

/** Bảng danh sách ví: hiển thị số dư ban đầu và số dư hiện tại do backend tính. */
export function WalletList({ wallets, onEdit, onDelete }: WalletListProps) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Tên ví</th>
            <th>Loại ví</th>
            <th className="align-right">Số dư ban đầu</th>
            <th className="align-right">Số dư hiện tại</th>
            <th>Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {wallets.map((wallet) => (
            <tr key={wallet.id}>
              <td>
                <strong>{wallet.name}</strong>
              </td>
              <td>{WALLET_TYPE_LABELS[wallet.type]}</td>
              <td className="align-right">{formatCurrency(wallet.initialBalance)}</td>
              <td
                className={`align-right amount${
                  wallet.currentBalance.startsWith('-') ? ' amount-negative' : ''
                }`}
              >
                {formatCurrency(wallet.currentBalance)}
              </td>
              <td>
                <div className="row-actions">
                  <button
                    type="button"
                    className="btn btn-small btn-secondary"
                    aria-label={`Sửa ví ${wallet.name}`}
                    onClick={() => onEdit(wallet)}
                  >
                    Sửa
                  </button>
                  <button
                    type="button"
                    className="btn btn-small btn-danger"
                    aria-label={`Xóa ví ${wallet.name}`}
                    onClick={() => onDelete(wallet)}
                  >
                    Xóa
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
