import { describe, expect, it } from 'vitest';
import {
  createWalletSchema,
  updateWalletSchema,
} from '../../src/validation/wallet.schema';
import {
  nonNegativeMoneySchema,
  positiveMoneySchema,
  signedMoneySchema,
  uuidSchema,
} from '../../src/validation/common';
import { formatMoney } from '../../src/utils/money';

describe('Wallet Zod schemas', () => {
  it('chấp nhận dữ liệu tạo ví hợp lệ và trim tên', () => {
    const parsed = createWalletSchema.parse({
      name: '  Tiền mặt  ',
      type: 'cash',
      initialBalance: '1000000.00',
    });
    expect(parsed).toEqual({
      name: 'Tiền mặt',
      type: 'cash',
      initialBalance: '1000000.00',
    });
  });

  it('từ chối tên rỗng, tên quá 100 ký tự, loại ví sai', () => {
    expect(() =>
      createWalletSchema.parse({ name: '   ', type: 'cash', initialBalance: '0.00' }),
    ).toThrow();
    expect(() =>
      createWalletSchema.parse({ name: 'a'.repeat(101), type: 'cash', initialBalance: '0.00' }),
    ).toThrow();
    expect(() =>
      createWalletSchema.parse({ name: 'Ví', type: 'credit', initialBalance: '0.00' }),
    ).toThrow();
  });

  it('từ chối số dư âm, quá 2 chữ số thập phân, không phải chuỗi và trường lạ', () => {
    for (const initialBalance of ['-1', '-0.01', '100.123', 'abc', '1e6', '']) {
      expect(() =>
        createWalletSchema.parse({ name: 'Ví', type: 'cash', initialBalance }),
      ).toThrow();
    }
    expect(() =>
      createWalletSchema.parse({ name: 'Ví', type: 'cash', initialBalance: 1000 }),
    ).toThrow();
    expect(() =>
      createWalletSchema.parse({
        name: 'Ví',
        type: 'cash',
        initialBalance: '0.00',
        currentBalance: '100.00',
      }),
    ).toThrow();
  });

  it('update yêu cầu ít nhất một trường và cho phép cập nhật từng phần', () => {
    expect(() => updateWalletSchema.parse({})).toThrow();
    expect(updateWalletSchema.parse({ name: 'Mới' })).toEqual({ name: 'Mới' });
    expect(updateWalletSchema.parse({ initialBalance: '0' })).toEqual({ initialBalance: '0' });
    expect(() => updateWalletSchema.parse({ type: 'savings' })).toThrow();
  });
});

describe('Money helpers', () => {
  it('validate đúng các mẫu tiền không âm, dương và có dấu', () => {
    expect(nonNegativeMoneySchema.safeParse('0.00').success).toBe(true);
    expect(nonNegativeMoneySchema.safeParse('100000.5').success).toBe(true);
    expect(nonNegativeMoneySchema.safeParse('100000.555').success).toBe(false);

    expect(positiveMoneySchema.safeParse('0').success).toBe(false);
    expect(positiveMoneySchema.safeParse('0.00').success).toBe(false);
    expect(positiveMoneySchema.safeParse('0.01').success).toBe(true);
    expect(positiveMoneySchema.safeParse('250000.50').success).toBe(true);
    expect(positiveMoneySchema.safeParse('-5').success).toBe(false);

    expect(signedMoneySchema.safeParse('-50000.00').success).toBe(true);
    expect(signedMoneySchema.safeParse('100000').success).toBe(true);
    expect(signedMoneySchema.safeParse('100000.123').success).toBe(false);
  });

  it('formatMoney chuẩn hóa về 2 chữ số thập phân và xử lý số âm', () => {
    expect(formatMoney('1000000')).toBe('1000000.00');
    expect(formatMoney('1000000.5')).toBe('1000000.50');
    expect(formatMoney('-50000')).toBe('-50000.00');
    expect(formatMoney('-0.00')).toBe('0.00');
    expect(formatMoney(null)).toBe('0.00');
    expect(formatMoney('0010.5')).toBe('10.50');
  });

  it('uuidSchema chỉ nhận UUID hợp lệ', () => {
    expect(uuidSchema.safeParse('123e4567-e89b-12d3-a456-426614174000').success).toBe(true);
    expect(uuidSchema.safeParse('not-a-uuid').success).toBe(false);
  });
});
