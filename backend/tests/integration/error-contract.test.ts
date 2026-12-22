import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { Request, Response } from 'express';
import { closePool } from '../../src/db/pool';
import { errorHandler } from '../../src/middleware/error-handler';
import { api, seedWallet } from '../helpers/test-app';
import { setupTestDatabase, truncateAll } from '../helpers/test-db';

beforeAll(async () => {
  await setupTestDatabase();
});

beforeEach(async () => {
  await truncateAll();
});

afterAll(async () => {
  await closePool();
});

describe('API error contract', () => {
  it('trả 404 NOT_FOUND theo envelope thống nhất cho đường dẫn không tồn tại', async () => {
    const response = await api().get('/api/khong-ton-tai');
    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: expect.any(String),
      },
    });
  });

  it('trả 400 VALIDATION_ERROR kèm details cho lỗi validate params/body', async () => {
    const invalidId = await api().get('/api/wallets/not-a-uuid');
    expect(invalidId.status).toBe(400);
    expect(invalidId.body.error.code).toBe('VALIDATION_ERROR');
    expect(invalidId.body.error.details).toEqual([
      { field: 'walletId', message: expect.any(String) },
    ]);

    const invalidBody = await api().post('/api/transactions').send({
      walletId: 'bad',
      categoryId: 'bad',
      type: 'expense',
      amount: '-5',
      transactionDate: '2099-01-01',
    });
    expect(invalidBody.status).toBe(400);
    expect(invalidBody.body.error.code).toBe('VALIDATION_ERROR');
    expect(invalidBody.body.error.message).toBe('Dữ liệu không hợp lệ');
    const fields = invalidBody.body.error.details.map((detail: { field: string }) => detail.field);
    expect(fields).toEqual(
      expect.arrayContaining(['walletId', 'categoryId', 'amount', 'transactionDate']),
    );
  });

  it('trả 400 VALIDATION_ERROR khi body JSON sai định dạng', async () => {
    const response = await api()
      .post('/api/wallets')
      .set('Content-Type', 'application/json')
      .send('{"name": "Ví"');
    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: { code: 'VALIDATION_ERROR', message: 'Dữ liệu không hợp lệ' },
    });
  });

  it('trả 409 CONFLICT theo envelope thống nhất', async () => {
    await seedWallet({ name: 'Ví trùng' });
    const response = await api()
      .post('/api/wallets')
      .send({ name: 'VÍ TRÙNG', type: 'cash', initialBalance: '0.00' });
    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: { code: 'CONFLICT', message: 'Tên ví đã tồn tại' },
    });
  });

  it('trả 404 NOT_FOUND cho tài nguyên không tồn tại', async () => {
    const response = await api().get('/api/wallets/123e4567-e89b-12d3-a456-426614174999');
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('error handler che chi tiết lỗi lạ bằng 500 INTERNAL_ERROR', () => {
    const status = vi.fn().mockReturnThis();
    const json = vi.fn();
    const res = { status, json } as unknown as Response;
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    errorHandler(new Error('chi tiết nhạy cảm của DB'), {} as Request, res, vi.fn());

    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Đã xảy ra lỗi, vui lòng thử lại sau',
      },
    });
    expect(consoleSpy).toHaveBeenCalled();
    consoleSpy.mockRestore();
  });
});
