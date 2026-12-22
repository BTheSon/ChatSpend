import path from 'node:path';
import dotenv from 'dotenv';

// Nạp biến môi trường từ backend/.env (nếu có) trước khi đọc cấu hình.
dotenv.config({ path: path.resolve(__dirname, '..', '..', '.env') });

export interface AppEnv {
  port: number;
  databaseUrl: string;
  corsOrigin: string;
  nodeEnv: string;
}

/**
 * Đọc cấu hình môi trường tại thời điểm gọi (không cache) để test có thể
 * trỏ DATABASE_URL sang database kiểm thử trước khi tạo pool.
 */
export function getEnv(): AppEnv {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL là bắt buộc để kết nối PostgreSQL');
  }

  const port = Number(process.env.PORT ?? 3000);
  if (!Number.isInteger(port) || port <= 0) {
    throw new Error('PORT phải là số nguyên dương');
  }

  return {
    port,
    databaseUrl,
    corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
    nodeEnv: process.env.NODE_ENV ?? 'development',
  };
}
