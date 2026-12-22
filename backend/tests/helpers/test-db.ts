import path from 'node:path';
import runner from 'node-pg-migrate';
import { query } from '../../src/db/pool';

let migrated = false;

/** Chạy migration trên TEST_DATABASE_URL (idempotent) rồi dọn sạch dữ liệu. */
export async function setupTestDatabase(): Promise<void> {
  if (!migrated) {
    const databaseUrl = process.env.TEST_DATABASE_URL;
    if (!databaseUrl) {
      throw new Error('TEST_DATABASE_URL chưa được cấu hình');
    }
    await runner({
      databaseUrl,
      dir: path.resolve(__dirname, '..', '..', 'migrations'),
      direction: 'up',
      migrationsTable: 'pgmigrations',
      log: () => undefined,
    });
    migrated = true;
  }
  await truncateAll();
}

/** Xóa sạch ba bảng nghiệp vụ giữa các test (không đụng schema khác của Supabase). */
export async function truncateAll(): Promise<void> {
  await query('TRUNCATE TABLE transactions, categories, wallets RESTART IDENTITY CASCADE');
}
