import { query } from '../db/pool';
import { AppError } from '../utils/app-error';
import { formatMoney } from '../utils/money';
import { isForeignKeyViolation, isUniqueViolation } from '../utils/pg-error';
import {
  Wallet,
  WalletCreateInput,
  WalletType,
  WalletUpdateInput,
} from '../types/domain';

interface WalletRow {
  id: string;
  name: string;
  type: WalletType;
  initial_balance: string;
  current_balance: string;
  created_at: Date | string;
  updated_at: Date | string;
}

/**
 * SQL nền tính số dư hiện tại dẫn xuất từ initial_balance và toàn bộ giao dịch.
 * Không có cột current_balance trong bảng wallets nên số dư không bao giờ lệch.
 */
const WALLET_SELECT = `
  SELECT
    w.id,
    w.name,
    w.type,
    w.initial_balance::text AS initial_balance,
    (
      w.initial_balance
      + COALESCE(SUM(CASE WHEN t.type = 'income' THEN t.amount ELSE 0 END), 0)
      - COALESCE(SUM(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END), 0)
    )::numeric(15,2)::text AS current_balance,
    w.created_at,
    w.updated_at
  FROM wallets w
  LEFT JOIN transactions t ON t.wallet_id = w.id
`;

function mapWallet(row: WalletRow): Wallet {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    initialBalance: formatMoney(row.initial_balance),
    currentBalance: formatMoney(row.current_balance),
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

/** Lấy tất cả ví kèm số dư hiện tại đã tính dẫn xuất. */
export async function listWallets(): Promise<Wallet[]> {
  const result = await query<WalletRow>(
    `${WALLET_SELECT} GROUP BY w.id ORDER BY w.created_at ASC, lower(w.name) ASC`,
  );
  return result.rows.map(mapWallet);
}

/** Lấy chi tiết một ví; ném 404 nếu không tồn tại. */
export async function getWallet(id: string): Promise<Wallet> {
  const result = await query<WalletRow>(`${WALLET_SELECT} WHERE w.id = $1::uuid GROUP BY w.id`, [
    id,
  ]);
  if (result.rowCount === 0) {
    throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy ví');
  }
  return mapWallet(result.rows[0]);
}

/**
 * Tạo ví mới. Tên ví được chuẩn hóa khoảng trắng; trùng tên (không phân biệt
 * hoa/thường) do unique index lower(name) chặn và được đổi thành 409.
 */
export async function createWallet(input: WalletCreateInput): Promise<Wallet> {
  try {
    const result = await query<{ id: string }>(
      `INSERT INTO wallets (name, type, initial_balance, created_at, updated_at)
       VALUES ($1, $2, $3::numeric, now(), now())
       RETURNING id`,
      [input.name.trim(), input.type, input.initialBalance],
    );
    return await getWallet(result.rows[0].id);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError(409, 'CONFLICT', 'Tên ví đã tồn tại');
    }
    throw error;
  }
}

/**
 * Cập nhật ví theo kiểu PATCH: chỉ ghi các trường được gửi lên.
 * Sửa initial_balance làm current_balance thay đổi đúng chênh lệch vì số dư
 * luôn được tính lại từ công thức dẫn xuất khi đọc.
 */
export async function updateWallet(id: string, input: WalletUpdateInput): Promise<Wallet> {
  const assignments: string[] = [];
  const params: unknown[] = [];

  if (input.name !== undefined) {
    params.push(input.name.trim());
    assignments.push(`name = $${params.length}`);
  }
  if (input.type !== undefined) {
    params.push(input.type);
    assignments.push(`type = $${params.length}`);
  }
  if (input.initialBalance !== undefined) {
    params.push(input.initialBalance);
    assignments.push(`initial_balance = $${params.length}::numeric`);
  }

  if (assignments.length === 0) {
    return getWallet(id);
  }

  params.push(id);
  assignments.push('updated_at = now()');

  try {
    const result = await query<{ id: string }>(
      `UPDATE wallets SET ${assignments.join(', ')} WHERE id = $${params.length}::uuid RETURNING id`,
      params,
    );
    if (result.rowCount === 0) {
      throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy ví');
    }
    return await getWallet(id);
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (isUniqueViolation(error)) {
      throw new AppError(409, 'CONFLICT', 'Tên ví đã tồn tại');
    }
    throw error;
  }
}

/**
 * Xóa ví: Service kiểm tra tồn tại (404) và kiểm tra còn giao dịch (409) trước,
 * khóa ngoại ON DELETE RESTRICT là lớp bảo vệ cuối cùng nếu có ghi đồng thời.
 */
export async function deleteWallet(id: string): Promise<void> {
  const existing = await query<{ id: string }>('SELECT id FROM wallets WHERE id = $1::uuid', [id]);
  if (existing.rowCount === 0) {
    throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy ví');
  }

  const used = await query<{ exists: boolean }>(
    'SELECT EXISTS (SELECT 1 FROM transactions WHERE wallet_id = $1::uuid) AS exists',
    [id],
  );
  if (used.rows[0]?.exists) {
    throw new AppError(409, 'CONFLICT', 'Không thể xóa ví đang có giao dịch');
  }

  try {
    await query('DELETE FROM wallets WHERE id = $1::uuid', [id]);
  } catch (error) {
    if (isForeignKeyViolation(error)) {
      throw new AppError(409, 'CONFLICT', 'Không thể xóa ví đang có giao dịch');
    }
    throw error;
  }
}
