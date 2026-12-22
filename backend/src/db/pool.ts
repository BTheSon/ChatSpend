import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';
import { getEnv } from '../config/env';

let pool: Pool | null = null;

/**
 * Trả về connection pool dùng chung. Pool được tạo lười để test có thể đổi
 * DATABASE_URL sang database kiểm thử (xem tests/setup.ts).
 */
export function getPool(): Pool {
  if (!pool) {
    pool = new Pool({
      connectionString: getEnv().databaseUrl,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 15_000,
    });
    pool.on('error', (error) => {
      console.error('Lỗi kết nối PostgreSQL không mong đợi:', error);
    });
  }
  return pool;
}

export async function closePool(): Promise<void> {
  if (pool) {
    const current = pool;
    pool = null;
    await current.end();
  }
}

/** Chạy một câu SQL tham số hóa trên pool chung. */
export function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<QueryResult<T>> {
  return getPool().query<T>(text, params);
}

/**
 * Bọc một nhóm thao tác trong transaction PostgreSQL.
 * Mọi thay đổi giao dịch (thêm/sửa/xóa) chạy trong helper này để đảm bảo
 * nguyên tắc "tất cả hoặc không thay đổi gì" (FR-018).
 */
export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
