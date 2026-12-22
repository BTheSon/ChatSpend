import { PoolClient } from 'pg';
import { query, withTransaction } from '../db/pool';
import { AppError } from '../utils/app-error';
import { formatMoney } from '../utils/money';
import {
  CategoryType,
  PaginatedTransactions,
  Transaction,
  TransactionCreateInput,
  TransactionFilters,
  TransactionListQuery,
  TransactionUpdateInput,
  WalletType,
} from '../types/domain';

interface TransactionRow {
  id: string;
  type: CategoryType;
  amount: string;
  transaction_date: string;
  note: string | null;
  created_at: Date | string;
  updated_at: Date | string;
  wallet_id: string;
  wallet_name: string;
  wallet_type: WalletType;
  category_id: string;
  category_name: string;
  category_type: CategoryType;
  category_icon: string;
  category_color: string;
}

interface ExistingTransactionRow {
  id: string;
  wallet_id: string;
  category_id: string;
  type: CategoryType;
  amount: string;
  transaction_date_text: string;
  note: string | null;
}

const TRANSACTION_SELECT = `
  SELECT
    t.id,
    t.type,
    t.amount::text AS amount,
    to_char(t.transaction_date, 'YYYY-MM-DD') AS transaction_date,
    t.note,
    t.created_at,
    t.updated_at,
    w.id AS wallet_id,
    w.name AS wallet_name,
    w.type AS wallet_type,
    c.id AS category_id,
    c.name AS category_name,
    c.type AS category_type,
    c.icon AS category_icon,
    c.color::text AS category_color
  FROM transactions t
  JOIN wallets w ON w.id = t.wallet_id
  JOIN categories c ON c.id = t.category_id
`;

function mapTransaction(row: TransactionRow): Transaction {
  return {
    id: row.id,
    wallet: {
      id: row.wallet_id,
      name: row.wallet_name,
      type: row.wallet_type,
    },
    category: {
      id: row.category_id,
      name: row.category_name,
      type: row.category_type,
      icon: row.category_icon,
      color: row.category_color.trim(),
    },
    type: row.type,
    amount: formatMoney(row.amount),
    transactionDate: row.transaction_date,
    note: row.note,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

/** Chuẩn hóa ghi chú: chuỗi rỗng hoặc chỉ khoảng trắng được lưu là NULL. */
function normalizeNote(note: string | null | undefined): string | null {
  if (note === null || note === undefined) return null;
  const trimmed = note.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/** Thoát ký tự đại diện của LIKE để từ khóa được hiểu theo nghĩa đen. */
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

/**
 * Dựng mệnh đề WHERE dùng chung cho danh sách giao dịch và thống kê.
 * Các điều kiện (từ khóa, ngày, danh mục, ví) luôn kết hợp bằng AND.
 */
export function buildTransactionFilter(filters: TransactionFilters): {
  whereSql: string;
  params: unknown[];
} {
  const conditions: string[] = [];
  const params: unknown[] = [];

  const keyword = filters.keyword?.trim();
  if (keyword) {
    params.push(`%${escapeLike(keyword)}%`);
    const placeholder = `$${params.length}`;
    conditions.push(
      `(COALESCE(t.note, '') ILIKE ${placeholder} ESCAPE '\\' OR c.name ILIKE ${placeholder} ESCAPE '\\' OR w.name ILIKE ${placeholder} ESCAPE '\\')`,
    );
  }
  if (filters.from) {
    params.push(filters.from);
    conditions.push(`t.transaction_date >= $${params.length}::date`);
  }
  if (filters.to) {
    params.push(filters.to);
    conditions.push(`t.transaction_date <= $${params.length}::date`);
  }
  if (filters.categoryId) {
    params.push(filters.categoryId);
    conditions.push(`t.category_id = $${params.length}::uuid`);
  }
  if (filters.walletId) {
    params.push(filters.walletId);
    conditions.push(`t.wallet_id = $${params.length}::uuid`);
  }

  return {
    whereSql: conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '',
    params,
  };
}

async function findTransactionById(
  id: string,
  client?: PoolClient,
): Promise<Transaction | null> {
  const sql = `${TRANSACTION_SELECT} WHERE t.id = $1::uuid`;
  const result = client
    ? await client.query<TransactionRow>(sql, [id])
    : await query<TransactionRow>(sql, [id]);
  return result.rows[0] ? mapTransaction(result.rows[0]) : null;
}

/** Lấy chi tiết giao dịch; ném 404 nếu không tồn tại. */
export async function getTransaction(id: string): Promise<Transaction> {
  const transaction = await findTransactionById(id);
  if (!transaction) {
    throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy giao dịch');
  }
  return transaction;
}

/**
 * Tìm kiếm, lọc và phân trang giao dịch.
 * Thứ tự mặc định: ngày giao dịch mới nhất trước, cùng ngày theo lần ghi nhận gần nhất.
 */
export async function listTransactions(
  input: TransactionListQuery,
): Promise<PaginatedTransactions> {
  const { whereSql, params } = buildTransactionFilter(input);

  const countResult = await query<{ total: number }>(
    `SELECT COUNT(*)::int AS total
     FROM transactions t
     JOIN wallets w ON w.id = t.wallet_id
     JOIN categories c ON c.id = t.category_id
     ${whereSql}`,
    params,
  );
  const total = countResult.rows[0]?.total ?? 0;

  const limitPlaceholder = `$${params.length + 1}`;
  const offsetPlaceholder = `$${params.length + 2}`;
  const offset = (input.page - 1) * input.pageSize;
  const listResult = await query<TransactionRow>(
    `${TRANSACTION_SELECT}
     ${whereSql}
     ORDER BY t.transaction_date DESC, t.created_at DESC, t.id DESC
     LIMIT ${limitPlaceholder} OFFSET ${offsetPlaceholder}`,
    [...params, input.pageSize, offset],
  );

  return {
    items: listResult.rows.map(mapTransaction),
    meta: { page: input.page, pageSize: input.pageSize, total },
  };
}

/**
 * Thêm giao dịch trong một transaction DB:
 * 1. Xác nhận ví và danh mục tồn tại (404 nếu không).
 * 2. Xác nhận loại danh mục khớp loại giao dịch (400 nếu lệch).
 * 3. Chỉ INSERT vào transactions; số dư ví tự đúng nhờ công thức dẫn xuất.
 */
export async function createTransaction(input: TransactionCreateInput): Promise<Transaction> {
  return withTransaction(async (client) => {
    const wallet = await client.query<{ id: string }>(
      'SELECT id FROM wallets WHERE id = $1::uuid',
      [input.walletId],
    );
    if (wallet.rowCount === 0) {
      throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy ví');
    }

    const category = await client.query<{ type: CategoryType }>(
      'SELECT type FROM categories WHERE id = $1::uuid',
      [input.categoryId],
    );
    if (category.rowCount === 0) {
      throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy danh mục');
    }
    if (category.rows[0].type !== input.type) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Loại danh mục không khớp với loại giao dịch', [
        { field: 'categoryId', message: 'Loại danh mục không khớp với loại giao dịch' },
      ]);
    }

    const inserted = await client.query<{ id: string }>(
      `INSERT INTO transactions
         (wallet_id, category_id, type, amount, transaction_date, note, created_at, updated_at)
       VALUES ($1::uuid, $2::uuid, $3, $4::numeric, $5::date, $6, now(), now())
       RETURNING id`,
      [
        input.walletId,
        input.categoryId,
        input.type,
        input.amount,
        input.transactionDate,
        normalizeNote(input.note),
      ],
    );

    const created = await findTransactionById(inserted.rows[0].id, client);
    return created as Transaction;
  });
}

/**
 * Sửa giao dịch trong một transaction DB. Khóa dòng giao dịch (FOR UPDATE),
 * kiểm tra lại ví/danh mục/loại sau khi gộp các trường cũ và mới, rồi UPDATE.
 * Vì số dư là dẫn xuất, đổi số tiền/loại/ví tự hoàn tác ảnh hưởng cũ và áp
 * dụng ảnh hưởng mới đúng một lần khi đọc lại ví.
 */
export async function updateTransaction(
  id: string,
  input: TransactionUpdateInput,
): Promise<Transaction> {
  return withTransaction(async (client) => {
    const existingResult = await client.query<ExistingTransactionRow>(
      `SELECT id, wallet_id, category_id, type, amount::text AS amount,
              to_char(transaction_date, 'YYYY-MM-DD') AS transaction_date_text, note
       FROM transactions
       WHERE id = $1::uuid
       FOR UPDATE`,
      [id],
    );
    if (existingResult.rowCount === 0) {
      throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy giao dịch');
    }
    const existing = existingResult.rows[0];

    const walletId = input.walletId ?? existing.wallet_id;
    const categoryId = input.categoryId ?? existing.category_id;
    const type = input.type ?? existing.type;
    const amount = input.amount ?? existing.amount;
    const transactionDate = input.transactionDate ?? existing.transaction_date_text;
    const note = input.note !== undefined ? normalizeNote(input.note) : existing.note;

    const wallet = await client.query<{ id: string }>(
      'SELECT id FROM wallets WHERE id = $1::uuid',
      [walletId],
    );
    if (wallet.rowCount === 0) {
      throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy ví');
    }

    const category = await client.query<{ type: CategoryType }>(
      'SELECT type FROM categories WHERE id = $1::uuid',
      [categoryId],
    );
    if (category.rowCount === 0) {
      throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy danh mục');
    }
    if (category.rows[0].type !== type) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Loại danh mục không khớp với loại giao dịch', [
        { field: 'categoryId', message: 'Loại danh mục không khớp với loại giao dịch' },
      ]);
    }

    await client.query(
      `UPDATE transactions
       SET wallet_id = $1::uuid,
           category_id = $2::uuid,
           type = $3,
           amount = $4::numeric,
           transaction_date = $5::date,
           note = $6,
           updated_at = now()
       WHERE id = $7::uuid`,
      [walletId, categoryId, type, amount, transactionDate, note, id],
    );

    const updated = await findTransactionById(id, client);
    return updated as Transaction;
  });
}

/** Xóa cứng giao dịch; không tìm thấy trả 404. Số dư ví tự cập nhật khi đọc lại. */
export async function deleteTransaction(id: string): Promise<void> {
  const result = await query<{ id: string }>(
    'DELETE FROM transactions WHERE id = $1::uuid RETURNING id',
    [id],
  );
  if (result.rowCount === 0) {
    throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy giao dịch');
  }
}
