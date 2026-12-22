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

describe('Categories API (US2)', () => {
  it('trả danh sách rỗng khi chưa có danh mục', async () => {
    const response = await api().get('/api/categories');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: [] });
  });

  it('tạo danh mục Thu/Chi, trả 201 kèm Location và lọc theo loại', async () => {
    const expense = await api().post('/api/categories').send({
      name: 'Ăn uống',
      type: 'expense',
      icon: 'utensils',
      color: '#F97316',
    });
    expect(expense.status).toBe(201);
    expect(expense.headers.location).toBe(`/api/categories/${expense.body.data.id}`);
    expect(expense.body.data).toMatchObject({
      name: 'Ăn uống',
      type: 'expense',
      icon: 'utensils',
      color: '#F97316',
    });

    const income = await api().post('/api/categories').send({
      name: 'Lương',
      type: 'income',
      icon: 'wallet',
      color: '#22C55E',
    });
    expect(income.status).toBe(201);

    const all = await api().get('/api/categories');
    expect(all.body.data).toHaveLength(2);

    const onlyExpense = await api().get('/api/categories?type=expense');
    expect(onlyExpense.status).toBe(200);
    expect(onlyExpense.body.data).toHaveLength(1);
    expect(onlyExpense.body.data[0].name).toBe('Ăn uống');

    const onlyIncome = await api().get('/api/categories?type=income');
    expect(onlyIncome.body.data).toHaveLength(1);
    expect(onlyIncome.body.data[0].name).toBe('Lương');

    const invalidType = await api().get('/api/categories?type=other');
    expect(invalidType.status).toBe(400);
    expect(invalidType.body.error.code).toBe('VALIDATION_ERROR');

    const detail = await api().get(`/api/categories/${expense.body.data.id}`);
    expect(detail.status).toBe(200);
    expect(detail.body.data.id).toBe(expense.body.data.id);
  });

  it('chặn trùng tên trong cùng loại nhưng cho phép cùng tên khác loại', async () => {
    await seedCategory({ name: 'Ăn uống', type: 'expense' });

    const duplicate = await api().post('/api/categories').send({
      name: 'ĂN UỐNG',
      type: 'expense',
      icon: 'utensils',
      color: '#F97316',
    });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe('CONFLICT');
    expect(duplicate.body.error.message).toBe('Tên danh mục đã tồn tại trong cùng loại');

    const differentType = await api().post('/api/categories').send({
      name: 'Ăn uống',
      type: 'income',
      icon: 'wallet',
      color: '#22C55E',
    });
    expect(differentType.status).toBe(201);

    const list = await api().get('/api/categories');
    expect(list.body.data).toHaveLength(2);
  });

  it('từ chối dữ liệu danh mục không hợp lệ bằng 400', async () => {
    const invalidPayloads = [
      { name: '', type: 'expense', icon: 'utensils', color: '#F97316' },
      { name: 'a'.repeat(101), type: 'expense', icon: 'utensils', color: '#F97316' },
      { name: 'Ăn uống', type: 'transfer', icon: 'utensils', color: '#F97316' },
      { name: 'Ăn uống', type: 'expense', icon: '', color: '#F97316' },
      { name: 'Ăn uống', type: 'expense', icon: 'a'.repeat(51), color: '#F97316' },
      { name: 'Ăn uống', type: 'expense', icon: 'utensils', color: 'F97316' },
      { name: 'Ăn uống', type: 'expense', icon: 'utensils', color: '#GGGGGG' },
      { name: 'Ăn uống', type: 'expense', icon: 'utensils', color: '#F97316', extra: 1 },
    ];
    for (const payload of invalidPayloads) {
      const response = await api().post('/api/categories').send(payload);
      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    }
    const list = await api().get('/api/categories');
    expect(list.body.data).toHaveLength(0);
  });

  it('sửa tên/icon/màu, cho phép đổi loại khi chưa dùng và chặn trùng tên', async () => {
    const category = await seedCategory({ name: 'Ăn uống', type: 'expense' });
    await seedCategory({ name: 'Di chuyển', type: 'expense' });

    const updateResponse = await api()
      .patch(`/api/categories/${category.id}`)
      .send({ name: 'Ăn uống ngoài', icon: 'coffee', color: '#EF4444' });
    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.data).toMatchObject({
      name: 'Ăn uống ngoài',
      icon: 'coffee',
      color: '#EF4444',
      type: 'expense',
    });

    const changeType = await api()
      .patch(`/api/categories/${category.id}`)
      .send({ type: 'income' });
    expect(changeType.status).toBe(200);
    expect(changeType.body.data.type).toBe('income');

    const duplicate = await api()
      .patch(`/api/categories/${category.id}`)
      .send({ name: 'di chuyển', type: 'expense' });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe('CONFLICT');

    const emptyUpdate = await api().patch(`/api/categories/${category.id}`).send({});
    expect(emptyUpdate.status).toBe(400);

    const invalidColor = await api()
      .patch(`/api/categories/${category.id}`)
      .send({ color: 'red' });
    expect(invalidColor.status).toBe(400);

    const notFound = await api()
      .patch(`/api/categories/${UNKNOWN_UUID}`)
      .send({ name: 'Không có' });
    expect(notFound.status).toBe(404);
    expect(notFound.body.error.code).toBe('NOT_FOUND');
  });

  it('chặn đổi loại danh mục đang được giao dịch sử dụng bằng 409', async () => {
    const wallet = await seedWallet();
    const category = await seedCategory({ name: 'Ăn uống', type: 'expense' });
    await seedTransaction({
      walletId: wallet.id,
      categoryId: category.id,
      type: 'expense',
      amount: '20000.00',
    });

    const response = await api()
      .patch(`/api/categories/${category.id}`)
      .send({ type: 'income' });
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('CONFLICT');
    expect(response.body.error.message).toContain('Không thể đổi loại');

    const after = await api().get(`/api/categories/${category.id}`);
    expect(after.body.data.type).toBe('expense');

    // Sửa tên/icon/màu khi đang được dùng vẫn được phép.
    const rename = await api()
      .patch(`/api/categories/${category.id}`)
      .send({ name: 'Ăn uống mới', color: '#111111' });
    expect(rename.status).toBe(200);
    expect(rename.body.data.name).toBe('Ăn uống mới');
  });

  it('xóa danh mục chưa dùng thành công, chặn xóa danh mục đang dùng và trả 404 khi không tồn tại', async () => {
    const unused = await seedCategory({ name: 'Chưa dùng' });
    const deleteUnused = await api().delete(`/api/categories/${unused.id}`);
    expect(deleteUnused.status).toBe(204);

    const getDeleted = await api().get(`/api/categories/${unused.id}`);
    expect(getDeleted.status).toBe(404);

    const deleteUnknown = await api().delete(`/api/categories/${UNKNOWN_UUID}`);
    expect(deleteUnknown.status).toBe(404);

    const wallet = await seedWallet();
    const used = await seedCategory({ name: 'Đang dùng' });
    const transaction = await seedTransaction({
      walletId: wallet.id,
      categoryId: used.id,
      type: 'expense',
      amount: '30000.00',
    });

    const deleteUsed = await api().delete(`/api/categories/${used.id}`);
    expect(deleteUsed.status).toBe(409);
    expect(deleteUsed.body.error.code).toBe('CONFLICT');
    expect(deleteUsed.body.error.message).toContain('Không thể xóa danh mục');

    const categoryAfter = await api().get(`/api/categories/${used.id}`);
    expect(categoryAfter.status).toBe(200);
    const transactionAfter = await api().get(`/api/transactions/${transaction.id}`);
    expect(transactionAfter.status).toBe(200);
  });
});
