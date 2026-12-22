import { describe, expect, it } from 'vitest';
import {
  createTransactionSchema,
  transactionListQuerySchema,
  updateTransactionSchema,
} from '../../src/validation/transaction.schema';
import { statisticsQuerySchema } from '../../src/validation/statistics.schema';
import { todayLocalDate } from '../../src/utils/money';

const walletId = '123e4567-e89b-12d3-a456-426614174000';
const categoryId = '223e4567-e89b-12d3-a456-426614174000';

const validTransaction = {
  walletId,
  categoryId,
  type: 'expense',
  amount: '100000.00',
  transactionDate: '2025-12-20',
  note: 'Ăn trưa',
};

describe('Transaction Zod schemas', () => {
  it('chấp nhận giao dịch hợp lệ với ghi chú tùy chọn', () => {
    expect(createTransactionSchema.parse(validTransaction)).toEqual(validTransaction);
    expect(createTransactionSchema.parse({ ...validTransaction, note: undefined }).note).toBeUndefined();
    expect(createTransactionSchema.parse({ ...validTransaction, note: null }).note).toBeNull();
  });

  it('từ chối số tiền 0, âm, quá 2 chữ số thập phân và không phải chuỗi', () => {
    for (const amount of ['0', '0.00', '-1000', '1000.123', 'abc', '']) {
      expect(() => createTransactionSchema.parse({ ...validTransaction, amount })).toThrow();
    }
    expect(() =>
      createTransactionSchema.parse({ ...validTransaction, amount: 1000 }),
    ).toThrow();
  });

  it('từ chối ngày sai định dạng, ngày không tồn tại và ngày tương lai', () => {
    for (const transactionDate of ['20-12-2025', '2025-02-30', '2025-13-01', '']) {
      expect(() =>
        createTransactionSchema.parse({ ...validTransaction, transactionDate }),
      ).toThrow();
    }
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 1);
    const future = `${futureDate.getFullYear()}-${String(futureDate.getMonth() + 1).padStart(2, '0')}-${String(futureDate.getDate()).padStart(2, '0')}`;
    expect(() =>
      createTransactionSchema.parse({ ...validTransaction, transactionDate: future }),
    ).toThrow();
    expect(
      createTransactionSchema.parse({
        ...validTransaction,
        transactionDate: todayLocalDate(),
      }).transactionDate,
    ).toBe(todayLocalDate());
  });

  it('từ chối ghi chú quá 500 ký tự, loại sai, UUID sai và trường lạ', () => {
    expect(() =>
      createTransactionSchema.parse({ ...validTransaction, note: 'a'.repeat(501) }),
    ).toThrow();
    expect(() =>
      createTransactionSchema.parse({ ...validTransaction, type: 'transfer' }),
    ).toThrow();
    expect(() =>
      createTransactionSchema.parse({ ...validTransaction, walletId: 'abc' }),
    ).toThrow();
    expect(() =>
      createTransactionSchema.parse({ ...validTransaction, unknown: 1 }),
    ).toThrow();
  });

  it('update yêu cầu ít nhất một trường', () => {
    expect(() => updateTransactionSchema.parse({})).toThrow();
    expect(updateTransactionSchema.parse({ amount: '5000' })).toEqual({ amount: '5000' });
    expect(() => updateTransactionSchema.parse({ type: 'invalid' })).toThrow();
  });
});

describe('Transaction list & statistics query schemas', () => {
  it('áp dụng mặc định phân trang và kiểm tra giới hạn', () => {
    expect(transactionListQuerySchema.parse({})).toEqual({ page: 1, pageSize: 20 });
    expect(transactionListQuerySchema.parse({ page: '2', pageSize: '100' })).toMatchObject({
      page: 2,
      pageSize: 100,
    });
    expect(() => transactionListQuerySchema.parse({ page: '0' })).toThrow();
    expect(() => transactionListQuerySchema.parse({ page: '1.5' })).toThrow();
    expect(() => transactionListQuerySchema.parse({ pageSize: '0' })).toThrow();
    expect(() => transactionListQuerySchema.parse({ pageSize: '101' })).toThrow();
  });

  it('từ chối khoảng ngày ngược và dữ liệu lọc sai kiểu', () => {
    expect(() =>
      transactionListQuerySchema.parse({ from: '2025-12-31', to: '2025-12-01' }),
    ).toThrow();
    expect(
      transactionListQuerySchema.parse({ from: '2025-12-01', to: '2025-12-01' }),
    ).toMatchObject({ from: '2025-12-01', to: '2025-12-01' });
    expect(() => transactionListQuerySchema.parse({ from: '2025-02-30' })).toThrow();
    expect(() => transactionListQuerySchema.parse({ categoryId: 'bad' })).toThrow();
    expect(() => transactionListQuerySchema.parse({ keyword: 'a'.repeat(201) })).toThrow();
  });

  it('statistics query cũng chặn khoảng ngày ngược', () => {
    expect(() =>
      statisticsQuerySchema.parse({ from: '2025-12-31', to: '2025-12-01' }),
    ).toThrow();
    expect(statisticsQuerySchema.parse({ keyword: '  ăn  ', walletId })).toMatchObject({
      walletId,
    });
  });
});
