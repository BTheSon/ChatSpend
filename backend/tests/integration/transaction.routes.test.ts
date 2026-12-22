import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { closePool } from '../../src/db/pool';
import { api, seedCategory, seedTransaction, seedWallet } from '../helpers/test-app';
import { setupTestDatabase, truncateAll } from '../helpers/test-db';

const UNKNOWN_UUID = '123e4567-e89b-12d3-a456-426614174999';

function localDateOffset(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

beforeAll(async () => {
  await setupTestDatabase();
});

beforeEach(async () => {
  await truncateAll();
});

afterAll(async () => {
  await closePool();
});

describe('Transactions API (US3)', () => {
  it('thêm, sửa số tiền/loại/ví và xóa giao dịch luôn cập nhật đúng số dư các ví', async () => {
    const walletA = await seedWallet({ name: 'Ví A', initialBalance: '1000000.00' });
    const walletB = await seedWallet({ name: 'Ví B', type: 'bank', initialBalance: '500000.00' });
    const food = await seedCategory({ name: 'Ăn uống', type: 'expense' });
    const salary = await seedCategory({ name: 'Lương', type: 'income' });

    // 1. Thêm giao dịch Chi 100.000 từ ví A.
    const createResponse = await api().post('/api/transactions').send({
      walletId: walletA.id,
      categoryId: food.id,
      type: 'expense',
      amount: '100000.00',
      transactionDate: '2025-12-20',
      note: '  Ăn trưa  ',
    });
    expect(createResponse.status).toBe(201);
    const created = createResponse.body.data;
    expect(createResponse.headers.location).toBe(`/api/transactions/${created.id}`);
    expect(created).toMatchObject({
      type: 'expense',
      amount: '100000.00',
      transactionDate: '2025-12-20',
      note: 'Ăn trưa',
      wallet: { id: walletA.id, name: 'Ví A', type: 'cash' },
      category: {
        id: food.id,
        name: 'Ăn uống',
        type: 'expense',
        icon: 'utensils',
        color: '#F97316',
      },
    });

    expect((await api().get(`/api/wallets/${walletA.id}`)).body.data.currentBalance).toBe(
      '900000.00',
    );
    expect((await api().get(`/api/wallets/${walletB.id}`)).body.data.currentBalance).toBe(
      '500000.00',
    );

    // 2. Sửa giao dịch sang ví B: A hoàn tác 100.000, B giảm 100.000.
    const moveResponse = await api()
      .patch(`/api/transactions/${created.id}`)
      .send({ walletId: walletB.id });
    expect(moveResponse.status).toBe(200);
    expect(moveResponse.body.data.wallet.id).toBe(walletB.id);
    expect((await api().get(`/api/wallets/${walletA.id}`)).body.data.currentBalance).toBe(
      '1000000.00',
    );
    expect((await api().get(`/api/wallets/${walletB.id}`)).body.data.currentBalance).toBe(
      '400000.00',
    );

    // 3. Sửa số tiền thành 150.000.
    const amountResponse = await api()
      .patch(`/api/transactions/${created.id}`)
      .send({ amount: '150000.00' });
    expect(amountResponse.status).toBe(200);
    expect(amountResponse.body.data.amount).toBe('150000.00');
    expect((await api().get(`/api/wallets/${walletB.id}`)).body.data.currentBalance).toBe(
      '350000.00',
    );

    // 4. Đổi sang giao dịch Thu 200.000 với danh mục Lương.
    const typeResponse = await api()
      .patch(`/api/transactions/${created.id}`)
      .send({ type: 'income', categoryId: salary.id, amount: '200000.00' });
    expect(typeResponse.status).toBe(200);
    expect(typeResponse.body.data.type).toBe('income');
    expect((await api().get(`/api/wallets/${walletB.id}`)).body.data.currentBalance).toBe(
      '700000.00',
    );
    expect((await api().get(`/api/wallets/${walletA.id}`)).body.data.currentBalance).toBe(
      '1000000.00',
    );

    // 5. Chuyển giao dịch Thu sang ví A: A tăng 200.000, B trở lại 500.000.
    const moveBack = await api()
      .patch(`/api/transactions/${created.id}`)
      .send({ walletId: walletA.id });
    expect(moveBack.status).toBe(200);
    expect((await api().get(`/api/wallets/${walletA.id}`)).body.data.currentBalance).toBe(
      '1200000.00',
    );
    expect((await api().get(`/api/wallets/${walletB.id}`)).body.data.currentBalance).toBe(
      '500000.00',
    );

    // 6. Xóa giao dịch: số dư A hoàn tác về 1.000.000.
    const deleteResponse = await api().delete(`/api/transactions/${created.id}`);
    expect(deleteResponse.status).toBe(204);
    expect((await api().get(`/api/wallets/${walletA.id}`)).body.data.currentBalance).toBe(
      '1000000.00',
    );
    expect((await api().get(`/api/wallets/${walletB.id}`)).body.data.currentBalance).toBe(
      '500000.00',
    );

    const getDeleted = await api().get(`/api/transactions/${created.id}`);
    expect(getDeleted.status).toBe(404);
    expect(getDeleted.body.error.code).toBe('NOT_FOUND');
  });

  it('khoản Thu làm tăng số dư ví và giữ chính xác 2 chữ số thập phân', async () => {
    const wallet = await seedWallet({ initialBalance: '1000000.00' });
    const category = await seedCategory({ type: 'income' });
    const created = await seedTransaction({
      walletId: wallet.id,
      categoryId: category.id,
      type: 'income',
      amount: '250000.50',
    });
    expect(created.amount).toBe('250000.50');

    const walletAfter = await api().get(`/api/wallets/${wallet.id}`);
    expect(walletAfter.body.data.currentBalance).toBe('1250000.50');
  });

  it('trừ chặn loại danh mục lệch, ví/danh mục không tồn tại và không thay đổi số dư', async () => {
    const wallet = await seedWallet({ initialBalance: '1000000.00' });
    const incomeCategory = await seedCategory({ type: 'income' });

    const mismatch = await api().post('/api/transactions').send({
      walletId: wallet.id,
      categoryId: incomeCategory.id,
      type: 'expense',
      amount: '100000.00',
      transactionDate: '2025-12-20',
    });
    expect(mismatch.status).toBe(400);
    expect(mismatch.body.error.code).toBe('VALIDATION_ERROR');
    expect(mismatch.body.error.message).toContain('Loại danh mục không khớp');

    const missingWallet = await api().post('/api/transactions').send({
      walletId: UNKNOWN_UUID,
      categoryId: incomeCategory.id,
      type: 'income',
      amount: '100000.00',
      transactionDate: '2025-12-20',
    });
    expect(missingWallet.status).toBe(404);

    const missingCategory = await api().post('/api/transactions').send({
      walletId: wallet.id,
      categoryId: UNKNOWN_UUID,
      type: 'income',
      amount: '100000.00',
      transactionDate: '2025-12-20',
    });
    expect(missingCategory.status).toBe(404);

    const list = await api().get('/api/transactions');
    expect(list.body.data).toHaveLength(0);
    expect(list.body.meta.total).toBe(0);
    expect((await api().get(`/api/wallets/${wallet.id}`)).body.data.currentBalance).toBe(
      '1000000.00',
    );
  });

  it('từ chối số tiền, ngày, ghi chú và trường dữ liệu không hợp lệ', async () => {
    const wallet = await seedWallet({ initialBalance: '1000000.00' });
    const category = await seedCategory({ type: 'expense' });
    const base = {
      walletId: wallet.id,
      categoryId: category.id,
      type: 'expense',
      amount: '100000.00',
      transactionDate: '2025-12-20',
    };

    const invalidPayloads: Record<string, unknown>[] = [
      { ...base, amount: '0' },
      { ...base, amount: '-1000' },
      { ...base, amount: '1000.123' },
      { ...base, amount: 'abc' },
      { ...base, amount: 1000 },
      { ...base, transactionDate: localDateOffset(1) },
      { ...base, transactionDate: '2025-02-30' },
      { ...base, transactionDate: '20-12-2025' },
      { ...base, note: 'a'.repeat(501) },
      { ...base, type: 'transfer' },
      { ...base, walletId: 'not-a-uuid' },
      { ...base, unknownField: true },
      { walletId: wallet.id, categoryId: category.id, type: 'expense', amount: '1' },
    ];

    for (const payload of invalidPayloads) {
      const response = await api().post('/api/transactions').send(payload);
      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    }

    const list = await api().get('/api/transactions');
    expect(list.body.data).toHaveLength(0);
    expect((await api().get(`/api/wallets/${wallet.id}`)).body.data.currentBalance).toBe(
      '1000000.00',
    );
  });

  it('sửa giao dịch sai dữ liệu trả lỗi và giữ nguyên giao dịch, số dư', async () => {
    const wallet = await seedWallet({ initialBalance: '1000000.00' });
    const otherWallet = await seedWallet({ initialBalance: '300000.00' });
    const expenseCategory = await seedCategory({ type: 'expense' });
    const incomeCategory = await seedCategory({ type: 'income' });
    const transaction = await seedTransaction({
      walletId: wallet.id,
      categoryId: expenseCategory.id,
      type: 'expense',
      amount: '100000.00',
      note: 'Ghi chú cũ',
    });

    const mismatch = await api()
      .patch(`/api/transactions/${transaction.id}`)
      .send({ categoryId: incomeCategory.id });
    expect(mismatch.status).toBe(400);
    expect(mismatch.body.error.code).toBe('VALIDATION_ERROR');

    const mismatchType = await api()
      .patch(`/api/transactions/${transaction.id}`)
      .send({ type: 'income' });
    expect(mismatchType.status).toBe(400);

    const missingWallet = await api()
      .patch(`/api/transactions/${transaction.id}`)
      .send({ walletId: UNKNOWN_UUID });
    expect(missingWallet.status).toBe(404);

    const missingCategory = await api()
      .patch(`/api/transactions/${transaction.id}`)
      .send({ categoryId: UNKNOWN_UUID });
    expect(missingCategory.status).toBe(404);

    const invalidAmount = await api()
      .patch(`/api/transactions/${transaction.id}`)
      .send({ amount: '0' });
    expect(invalidAmount.status).toBe(400);

    const futureDate = await api()
      .patch(`/api/transactions/${transaction.id}`)
      .send({ transactionDate: localDateOffset(1) });
    expect(futureDate.status).toBe(400);

    const emptyUpdate = await api().patch(`/api/transactions/${transaction.id}`).send({});
    expect(emptyUpdate.status).toBe(400);

    const unchanged = await api().get(`/api/transactions/${transaction.id}`);
    expect(unchanged.body.data).toMatchObject({
      wallet: { id: wallet.id },
      category: { id: expenseCategory.id },
      type: 'expense',
      amount: '100000.00',
      transactionDate: '2025-12-20',
      note: 'Ghi chú cũ',
    });
    expect((await api().get(`/api/wallets/${wallet.id}`)).body.data.currentBalance).toBe(
      '900000.00',
    );
    expect((await api().get(`/api/wallets/${otherWallet.id}`)).body.data.currentBalance).toBe(
      '300000.00',
    );

    // Sửa ghi chú: giữ nguyên khi không gửi, xóa khi gửi null.
    const keepNote = await api()
      .patch(`/api/transactions/${transaction.id}`)
      .send({ amount: '120000.00' });
    expect(keepNote.body.data.note).toBe('Ghi chú cũ');

    const clearNote = await api()
      .patch(`/api/transactions/${transaction.id}`)
      .send({ note: null });
    expect(clearNote.status).toBe(200);
    expect(clearNote.body.data.note).toBeNull();
  });

  it('trả 404/400 cho cập nhật và xóa giao dịch không tồn tại hoặc ID sai', async () => {
    const patchNotFound = await api()
      .patch(`/api/transactions/${UNKNOWN_UUID}`)
      .send({ amount: '5000' });
    expect(patchNotFound.status).toBe(404);

    const getNotFound = await api().get(`/api/transactions/${UNKNOWN_UUID}`);
    expect(getNotFound.status).toBe(404);

    const deleteNotFound = await api().delete(`/api/transactions/${UNKNOWN_UUID}`);
    expect(deleteNotFound.status).toBe(404);

    const invalidId = await api().get('/api/transactions/not-a-uuid');
    expect(invalidId.status).toBe(400);
  });

  it('sắp xếp ngày mới nhất trước, cùng ngày theo lần ghi nhận gần nhất và phân trang', async () => {
    const wallet = await seedWallet();
    const category = await seedCategory({ type: 'expense' });
    const wait = () => new Promise((resolve) => setTimeout(resolve, 20));

    const t1 = await seedTransaction({
      walletId: wallet.id,
      categoryId: category.id,
      transactionDate: '2025-12-01',
      note: 'T1',
    });
    await wait();
    const t2 = await seedTransaction({
      walletId: wallet.id,
      categoryId: category.id,
      transactionDate: '2025-12-05',
      note: 'T2',
    });
    await wait();
    const t3 = await seedTransaction({
      walletId: wallet.id,
      categoryId: category.id,
      transactionDate: '2025-12-05',
      note: 'T3',
    });
    await wait();
    const t4 = await seedTransaction({
      walletId: wallet.id,
      categoryId: category.id,
      transactionDate: '2025-12-10',
      note: 'T4',
    });

    const list = await api().get('/api/transactions');
    expect(list.status).toBe(200);
    expect(list.body.meta).toEqual({ page: 1, pageSize: 20, total: 4 });
    expect(list.body.data.map((item: { id: string }) => item.id)).toEqual([
      t4.id,
      t3.id,
      t2.id,
      t1.id,
    ]);

    const page1 = await api().get('/api/transactions?page=1&pageSize=2');
    expect(page1.body.data.map((item: { id: string }) => item.id)).toEqual([t4.id, t3.id]);
    expect(page1.body.meta).toEqual({ page: 1, pageSize: 2, total: 4 });

    const page2 = await api().get('/api/transactions?page=2&pageSize=2');
    expect(page2.body.data.map((item: { id: string }) => item.id)).toEqual([t2.id, t1.id]);

    const page3 = await api().get('/api/transactions?page=3&pageSize=2');
    expect(page3.body.data).toEqual([]);
    expect(page3.body.meta).toEqual({ page: 3, pageSize: 2, total: 4 });

    const detail = await api().get(`/api/transactions/${t1.id}`);
    expect(detail.status).toBe(200);
    expect(detail.body.data.id).toBe(t1.id);
  });
});
