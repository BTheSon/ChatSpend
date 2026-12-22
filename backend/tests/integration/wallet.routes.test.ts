import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { closePool } from '../../src/db/pool';
import { api, seedCategory, seedTransaction, seedWallet } from '../helpers/test-app';
import { setupTestDatabase, truncateAll } from '../helpers/test-db';

const UNKNOWN_UUID = '123e4567-e89b-12d3-a456-426614174999';

beforeAll(async () => {
  await setupTestDatabase();
});

beforeEach(async () => {
  await truncateAll();
});

afterAll(async () => {
  await closePool();
});

describe('Wallets API (US1)', () => {
  it('trả danh sách rỗng khi chưa có ví', async () => {
    const response = await api().get('/api/wallets');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: [] });
  });

  it('tạo ví, trả 201 kèm Location và số dư hiện tại bằng số dư ban đầu', async () => {
    const createResponse = await api().post('/api/wallets').send({
      name: 'Tiền mặt',
      type: 'cash',
      initialBalance: '1000000.00',
    });

    expect(createResponse.status).toBe(201);
    expect(createResponse.headers.location).toBe(`/api/wallets/${createResponse.body.data.id}`);
    const wallet = createResponse.body.data;
    expect(wallet).toMatchObject({
      name: 'Tiền mặt',
      type: 'cash',
      initialBalance: '1000000.00',
      currentBalance: '1000000.00',
    });
    expect(Number.isNaN(Date.parse(wallet.createdAt))).toBe(false);
    expect(Number.isNaN(Date.parse(wallet.updatedAt))).toBe(false);

    const listResponse = await api().get('/api/wallets');
    expect(listResponse.status).toBe(200);
    expect(listResponse.body.data).toHaveLength(1);
    expect(listResponse.body.data[0].id).toBe(wallet.id);

    const getResponse = await api().get(`/api/wallets/${wallet.id}`);
    expect(getResponse.status).toBe(200);
    expect(getResponse.body.data).toEqual(wallet);
  });

  it('chấp nhận đủ 4 loại ví và trim tên', async () => {
    for (const type of ['cash', 'bank', 'e_wallet', 'other']) {
      const response = await api()
        .post('/api/wallets')
        .send({ name: `  Ví ${type}  `, type, initialBalance: '0' });
      expect(response.status).toBe(201);
      expect(response.body.data.name).toBe(`Ví ${type}`);
      expect(response.body.data.initialBalance).toBe('0.00');
    }
  });

  it('từ chối trùng tên ví không phân biệt hoa/thường bằng 409', async () => {
    await seedWallet({ name: 'Tiền mặt' });

    const duplicate = await api()
      .post('/api/wallets')
      .send({ name: 'TIỀN MẶT', type: 'cash', initialBalance: '0.00' });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe('CONFLICT');
    expect(duplicate.body.error.message).toBe('Tên ví đã tồn tại');

    const list = await api().get('/api/wallets');
    expect(list.body.data).toHaveLength(1);
  });

  it('từ chối dữ liệu tạo ví không hợp lệ bằng 400 kèm chi tiết lỗi', async () => {
    const invalidCases: Record<string, unknown>[] = [
      { name: '', type: 'cash', initialBalance: '0.00' },
      { name: 'a'.repeat(101), type: 'cash', initialBalance: '0.00' },
      { name: 'Ví', type: 'savings', initialBalance: '0.00' },
      { name: 'Ví', type: 'cash', initialBalance: '-1' },
      { name: 'Ví', type: 'cash', initialBalance: '100.123' },
      { name: 'Ví', type: 'cash', initialBalance: 1000 },
      { name: 'Ví', type: 'cash', initialBalance: '0.00', extra: true },
    ];

    for (const payload of invalidCases) {
      const response = await api().post('/api/wallets').send(payload);
      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(Array.isArray(response.body.error.details)).toBe(true);
      expect(response.body.error.details.length).toBeGreaterThan(0);
      expect(response.body.error.details[0]).toHaveProperty('field');
      expect(response.body.error.details[0]).toHaveProperty('message');
    }

    const list = await api().get('/api/wallets');
    expect(list.body.data).toHaveLength(0);
  });

  it('tính số dư hiện tại dẫn xuất và cập nhật đúng khi sửa số dư ban đầu', async () => {
    const wallet = await seedWallet({ name: 'Ví chính', initialBalance: '1000000.00' });
    const expenseCategory = await seedCategory({ type: 'expense' });
    const incomeCategory = await seedCategory({ type: 'income' });

    await seedTransaction({
      walletId: wallet.id,
      categoryId: expenseCategory.id,
      type: 'expense',
      amount: '100000.00',
    });
    await seedTransaction({
      walletId: wallet.id,
      categoryId: incomeCategory.id,
      type: 'income',
      amount: '2000000.00',
    });

    const afterTransactions = await api().get(`/api/wallets/${wallet.id}`);
    expect(afterTransactions.body.data.currentBalance).toBe('2900000.00');

    // Sửa tên, loại và số dư ban đầu: số dư hiện tại thay đổi đúng chênh lệch.
    const updateResponse = await api()
      .patch(`/api/wallets/${wallet.id}`)
      .send({ name: 'Ví đổi tên', type: 'bank', initialBalance: '1200000.00' });
    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.data).toMatchObject({
      name: 'Ví đổi tên',
      type: 'bank',
      initialBalance: '1200000.00',
      currentBalance: '3100000.00',
    });

    const list = await api().get('/api/wallets');
    expect(list.body.data[0].currentBalance).toBe('3100000.00');
  });

  it('cho phép số dư hiện tại âm và giữ nguyên khi giao dịch vượt số dư', async () => {
    const wallet = await seedWallet({ name: 'Ví âm', initialBalance: '100000.00' });
    const category = await seedCategory({ type: 'expense' });
    await seedTransaction({
      walletId: wallet.id,
      categoryId: category.id,
      type: 'expense',
      amount: '250000.00',
    });

    const response = await api().get(`/api/wallets/${wallet.id}`);
    expect(response.status).toBe(200);
    expect(response.body.data.currentBalance).toBe('-150000.00');
  });

  it('từ chối cập nhật sai dữ liệu, trùng tên hoặc không tồn tại', async () => {
    const wallet = await seedWallet({ name: 'Ví A' });
    await seedWallet({ name: 'Ví B' });

    const emptyUpdate = await api().patch(`/api/wallets/${wallet.id}`).send({});
    expect(emptyUpdate.status).toBe(400);
    expect(emptyUpdate.body.error.code).toBe('VALIDATION_ERROR');

    const invalidUpdate = await api()
      .patch(`/api/wallets/${wallet.id}`)
      .send({ initialBalance: '-5' });
    expect(invalidUpdate.status).toBe(400);

    const duplicateUpdate = await api()
      .patch(`/api/wallets/${wallet.id}`)
      .send({ name: 'ví b' });
    expect(duplicateUpdate.status).toBe(409);
    expect(duplicateUpdate.body.error.code).toBe('CONFLICT');

    const notFoundUpdate = await api()
      .patch(`/api/wallets/${UNKNOWN_UUID}`)
      .send({ name: 'Không có' });
    expect(notFoundUpdate.status).toBe(404);
    expect(notFoundUpdate.body.error.code).toBe('NOT_FOUND');

    const invalidId = await api().get('/api/wallets/not-a-uuid');
    expect(invalidId.status).toBe(400);
  });

  it('xóa ví chưa có giao dịch thành công và trả 204', async () => {
    const wallet = await seedWallet({ name: 'Ví tạm' });

    const deleteResponse = await api().delete(`/api/wallets/${wallet.id}`);
    expect(deleteResponse.status).toBe(204);
    expect(deleteResponse.text).toBe('');

    const getResponse = await api().get(`/api/wallets/${wallet.id}`);
    expect(getResponse.status).toBe(404);

    const deleteAgain = await api().delete(`/api/wallets/${wallet.id}`);
    expect(deleteAgain.status).toBe(404);

    const deleteUnknown = await api().delete(`/api/wallets/${UNKNOWN_UUID}`);
    expect(deleteUnknown.status).toBe(404);
  });

  it('chặn xóa ví đang có giao dịch bằng 409 và giữ nguyên dữ liệu', async () => {
    const wallet = await seedWallet({ name: 'Ví đang dùng' });
    const category = await seedCategory({ type: 'expense' });
    const transaction = await seedTransaction({
      walletId: wallet.id,
      categoryId: category.id,
      type: 'expense',
      amount: '50000.00',
    });

    const deleteResponse = await api().delete(`/api/wallets/${wallet.id}`);
    expect(deleteResponse.status).toBe(409);
    expect(deleteResponse.body.error).toEqual({
      code: 'CONFLICT',
      message: 'Không thể xóa ví đang có giao dịch',
    });

    const walletAfter = await api().get(`/api/wallets/${wallet.id}`);
    expect(walletAfter.status).toBe(200);
    expect(walletAfter.body.data.currentBalance).toBe('950000.00');

    const transactionAfter = await api().get(`/api/transactions/${transaction.id}`);
    expect(transactionAfter.status).toBe(200);
    expect(transactionAfter.body.data.id).toBe(transaction.id);
  });
});
