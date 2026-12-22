/**
 * Migration 001: tạo ba bảng nghiệp vụ cốt lõi (wallets, categories, transactions).
 * Ràng buộc dữ liệu được đặt ngay tại DB để bảo vệ tính toàn vẹn kể cả khi Service bị bỏ qua:
 * - Tên ví duy nhất không phân biệt hoa/thường.
 * - Tên danh mục duy nhất trong cùng loại Thu/Chi.
 * - Khóa ngoại ON DELETE RESTRICT ngăn xóa ví/danh mục đang được giao dịch sử dụng.
 * - Số dư hiện tại KHÔNG được lưu thành cột mà luôn tính dẫn xuất từ giao dịch.
 */
exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE wallets (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name VARCHAR(100) NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('cash', 'bank', 'e_wallet', 'other')),
      initial_balance NUMERIC(15,2) NOT NULL CHECK (initial_balance >= 0),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE UNIQUE INDEX wallets_lower_name_unique ON wallets (lower(name));

    CREATE TABLE categories (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name VARCHAR(100) NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
      icon VARCHAR(50) NOT NULL,
      color CHAR(7) NOT NULL CHECK (color ~ '^#[0-9A-Fa-f]{6}$'),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE UNIQUE INDEX categories_type_lower_name_unique ON categories (type, lower(name));

    CREATE TABLE transactions (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      wallet_id UUID NOT NULL REFERENCES wallets(id) ON DELETE RESTRICT,
      category_id UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
      type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
      amount NUMERIC(15,2) NOT NULL CHECK (amount > 0),
      transaction_date DATE NOT NULL,
      note VARCHAR(500),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE INDEX transactions_wallet_date_idx ON transactions (wallet_id, transaction_date DESC);
    CREATE INDEX transactions_category_date_idx ON transactions (category_id, transaction_date DESC);
    CREATE INDEX transactions_date_created_idx ON transactions (transaction_date DESC, created_at DESC);
    CREATE INDEX transactions_created_idx ON transactions (created_at DESC);
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS transactions;
    DROP TABLE IF EXISTS categories;
    DROP TABLE IF EXISTS wallets;
  `);
};
