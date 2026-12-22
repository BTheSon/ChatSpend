import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { closePool, query } from '../../src/db/pool';
import { api } from '../helpers/test-app';
import { setupTestDatabase, truncateAll } from '../helpers/test-db';

beforeAll(async () => {
  await setupTestDatabase();

  // Seed 10.000 giao dịch bằng một câu SQL để kiểm tra hiệu năng tìm kiếm/lọc (SC-004).
  const wallet = await query<{ id: string }>(
    `INSERT INTO wallets (name, type, initial_balance)
     VALUES ('Ví hiệu năng', 'cash', 1000000)
     RETURNING id`,
  );
  const category = await query<{ id: string }>(
    `INSERT INTO categories (name, type, icon, color)
     VALUES ('Danh mục hiệu năng', 'expense', 'utensils', '#F97316')
     RETURNING id`,
  );

  await query(
    `INSERT INTO transactions
       (wallet_id, category_id, type, amount, transaction_date, note, created_at, updated_at)
     SELECT
       $1::uuid,
       $2::uuid,
       CASE WHEN g % 5 = 0 THEN 'income' ELSE 'expense' END,
       (1000 + (g % 500))::numeric(15,2),
       DATE '2025-01-01' + (g % 365),
       'Giao dịch hiệu năng ' || g,
       now(),
       now()
     FROM generate_series(1, 10000) AS g`,
    [wallet.rows[0].id, category.rows[0].id],
  );
});

afterAll(async () => {
  await truncateAll();
  await closePool();
});

describe('Search/filter performance (10,000 transactions)', () => {
  it('tìm kiếm và lọc kết hợp trên 10.000 giao dịch hoàn tất trong 2 giây', async () => {
    const searchStartedAt = Date.now();
    const searchResponse = await api().get(
      '/api/transactions?keyword=' +
        encodeURIComponent('năng') +
        '&from=2025-03-01&to=2025-09-30&page=1&pageSize=20',
    );
    const searchDuration = Date.now() - searchStartedAt;

    expect(searchResponse.status).toBe(200);
    expect(searchResponse.body.data.length).toBeGreaterThan(0);
    expect(searchResponse.body.data.length).toBeLessThanOrEqual(20);
    expect(searchResponse.body.meta.total).toBeGreaterThan(0);
    expect(searchDuration).toBeLessThan(2000);

    const statsStartedAt = Date.now();
    const statsResponse = await api().get('/api/statistics?from=2025-03-01&to=2025-09-30');
    const statsDuration = Date.now() - statsStartedAt;

    expect(statsResponse.status).toBe(200);
    expect(statsDuration).toBeLessThan(2000);
  });
});
