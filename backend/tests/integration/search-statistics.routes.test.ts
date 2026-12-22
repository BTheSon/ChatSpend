import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { closePool } from '../../src/db/pool';
import { api, seedCategory, seedTransaction, seedWallet } from '../helpers/test-app';
import { setupTestDatabase, truncateAll } from '../helpers/test-db';
import { Category, Transaction, Wallet } from '../../src/types/domain';

let walletCash: Wallet;
let walletBank: Wallet;
let categoryFood: Category;
let categoryTransport: Category;
let categorySalary: Category;
let tFoodLunch: Transaction;
let tSalary: Transaction;
let tTaxi: Transaction;
let tCoffee: Transaction;

beforeAll(async () => {
  await setupTestDatabase();
});

beforeEach(async () => {
  await truncateAll();

  walletCash = await seedWallet({ name: 'Tiền mặt', initialBalance: '1000000.00' });
  walletBank = await seedWallet({
    name: 'Ngân hàng',
    type: 'bank',
    initialBalance: '500000.00',
  });
  categoryFood = await seedCategory({
    name: 'Ăn uống',
    type: 'expense',
    icon: 'utensils',
    color: '#F97316',
  });
  categoryTransport = await seedCategory({
    name: 'Di chuyển',
    type: 'expense',
    icon: 'car',
    color: '#3B82F6',
  });
  categorySalary = await seedCategory({
    name: 'Lương',
    type: 'income',
    icon: 'wallet',
    color: '#22C55E',
  });

  tFoodLunch = await seedTransaction({
    walletId: walletCash.id,
    categoryId: categoryFood.id,
    type: 'expense',
    amount: '100000.00',
    transactionDate: '2025-12-05',
    note: 'Ăn trưa',
  });
  tSalary = await seedTransaction({
    walletId: walletBank.id,
    categoryId: categorySalary.id,
    type: 'income',
    amount: '2000000.00',
    transactionDate: '2025-12-20',
    note: 'Lương tháng 12',
  });
  tTaxi = await seedTransaction({
    walletId: walletBank.id,
    categoryId: categoryTransport.id,
    type: 'expense',
    amount: '50000.00',
    transactionDate: '2025-12-31',
    note: 'Taxi sân bay',
  });
  tCoffee = await seedTransaction({
    walletId: walletCash.id,
    categoryId: categoryFood.id,
    type: 'expense',
    amount: '30000.00',
    transactionDate: '2026-01-02',
    note: 'Cà phê',
  });
});

afterAll(async () => {
  await closePool();
});

function ids(body: { data: Transaction[] }): string[] {
  return body.data.map((item) => item.id);
}

describe('Search & statistics API (US4)', () => {
  it('tìm theo từ khóa trên ghi chú, tên danh mục, tên ví và không phân biệt hoa/thường', async () => {
    const byDiacritic = await api().get('/api/transactions?keyword=' + encodeURIComponent('ăn'));
    expect(byDiacritic.status).toBe(200);
    expect(ids(byDiacritic.body)).toEqual([tCoffee.id, tFoodLunch.id]);

    const byCategory = await api().get('/api/transactions?keyword=' + encodeURIComponent('LƯƠNG'));
    expect(ids(byCategory.body)).toEqual([tSalary.id]);

    const byWallet = await api().get('/api/transactions?keyword=' + encodeURIComponent('tiền'));
    expect(ids(byWallet.body)).toEqual([tCoffee.id, tFoodLunch.id]);

    const byNotePartial = await api().get('/api/transactions?keyword=' + encodeURIComponent('trưa'));
    expect(ids(byNotePartial.body)).toEqual([tFoodLunch.id]);

    const noAccent = await api().get('/api/transactions?keyword=' + encodeURIComponent('an'));
    expect(noAccent.body.data).toEqual([]);

    const whitespaceKeyword = await api().get('/api/transactions?keyword=' + encodeURIComponent('   '));
    expect(ids(whitespaceKeyword.body)).toHaveLength(4);

    // Ký tự đại diện của LIKE phải được hiểu theo nghĩa đen.
    const percentKeyword = await api().get('/api/transactions?keyword=' + encodeURIComponent('%'));
    expect(percentKeyword.body.data).toEqual([]);
  });

  it('lọc theo khoảng thời gian bao gồm cả hai đầu', async () => {
    const december = await api().get('/api/transactions?from=2025-12-05&to=2025-12-31');
    expect(ids(december.body)).toEqual([tTaxi.id, tSalary.id, tFoodLunch.id]);

    const sameDay = await api().get('/api/transactions?from=2025-12-31&to=2025-12-31');
    expect(ids(sameDay.body)).toEqual([tTaxi.id]);

    const untilStart = await api().get('/api/transactions?to=2025-12-05');
    expect(ids(untilStart.body)).toEqual([tFoodLunch.id]);

    const fromJanuary = await api().get('/api/transactions?from=2026-01-02');
    expect(ids(fromJanuary.body)).toEqual([tCoffee.id]);
  });

  it('kết hợp nhiều bộ lọc bằng AND', async () => {
    const combined = await api().get(
      `/api/transactions?from=2025-12-01&to=2025-12-31&categoryId=${categoryFood.id}&walletId=${walletCash.id}`,
    );
    expect(combined.status).toBe(200);
    expect(ids(combined.body)).toEqual([tFoodLunch.id]);

    const byWallet = await api().get(`/api/transactions?walletId=${walletBank.id}`);
    expect(ids(byWallet.body)).toEqual([tTaxi.id, tSalary.id]);

    const byCategory = await api().get(`/api/transactions?categoryId=${categoryFood.id}`);
    expect(ids(byCategory.body)).toEqual([tCoffee.id, tFoodLunch.id]);

    const noMatch = await api().get(
      `/api/transactions?categoryId=${categoryFood.id}&walletId=${walletBank.id}`,
    );
    expect(noMatch.status).toBe(200);
    expect(noMatch.body.data).toEqual([]);
    expect(noMatch.body.meta).toEqual({ page: 1, pageSize: 20, total: 0 });
  });

  it('phân trang trả đúng dữ liệu và meta', async () => {
    const page1 = await api().get('/api/transactions?page=1&pageSize=2');
    expect(ids(page1.body)).toEqual([tCoffee.id, tTaxi.id]);
    expect(page1.body.meta).toEqual({ page: 1, pageSize: 2, total: 4 });

    const page2 = await api().get('/api/transactions?page=2&pageSize=2');
    expect(ids(page2.body)).toEqual([tSalary.id, tFoodLunch.id]);
    expect(page2.body.meta).toEqual({ page: 2, pageSize: 2, total: 4 });

    const page3 = await api().get('/api/transactions?page=3&pageSize=2');
    expect(page3.body.data).toEqual([]);
    expect(page3.body.meta).toEqual({ page: 3, pageSize: 2, total: 4 });
  });

  it('từ chối bộ lọc không hợp lệ bằng 400', async () => {
    const invalidQueries = [
      'from=2025-12-31&to=2025-12-01',
      'from=2025-02-30',
      'to=2025-13-01',
      'categoryId=not-a-uuid',
      'walletId=not-a-uuid',
      'page=0',
      'pageSize=101',
      'keyword=' + 'a'.repeat(201),
    ];

    for (const qs of invalidQueries) {
      const listResponse = await api().get(`/api/transactions?${qs}`);
      expect(listResponse.status).toBe(400);
      expect(listResponse.body.error.code).toBe('VALIDATION_ERROR');

      const statsResponse = await api().get(`/api/statistics?${qs}`);
      if (qs.startsWith('page')) {
        // page/pageSize không thuộc tham số statistics nên bị bỏ qua.
        expect(statsResponse.status).toBe(200);
      } else {
        expect(statsResponse.status).toBe(400);
        expect(statsResponse.body.error.code).toBe('VALIDATION_ERROR');
      }
    }
  });

  it('thống kê không lọc trả đúng tổng thu, tổng chi, net, tổng số dư ví và số giao dịch', async () => {
    const response = await api().get('/api/statistics');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: {
        totalIncome: '2000000.00',
        totalExpense: '180000.00',
        net: '1820000.00',
        totalWalletBalance: '3320000.00',
        transactionCount: 4,
      },
    });

    const wallets = await api().get('/api/wallets');
    const balances = Object.fromEntries(
      wallets.body.data.map((wallet: Wallet) => [wallet.id, wallet.currentBalance]),
    );
    expect(balances[walletCash.id]).toBe('870000.00');
    expect(balances[walletBank.id]).toBe('2450000.00');
  });

  it('thống kê theo bộ lọc chỉ tính tập giao dịch lọc, tổng số dư ví giữ nguyên toàn bộ ví', async () => {
    const december = await api().get('/api/statistics?from=2025-12-01&to=2025-12-31');
    expect(december.body.data).toEqual({
      totalIncome: '2000000.00',
      totalExpense: '150000.00',
      net: '1850000.00',
      totalWalletBalance: '3320000.00',
      transactionCount: 3,
    });

    const cashOnly = await api().get(`/api/statistics?walletId=${walletCash.id}`);
    expect(cashOnly.body.data).toEqual({
      totalIncome: '0.00',
      totalExpense: '130000.00',
      net: '-130000.00',
      totalWalletBalance: '3320000.00',
      transactionCount: 2,
    });

    const foodOnly = await api().get(`/api/statistics?categoryId=${categoryFood.id}`);
    expect(foodOnly.body.data).toEqual({
      totalIncome: '0.00',
      totalExpense: '130000.00',
      net: '-130000.00',
      totalWalletBalance: '3320000.00',
      transactionCount: 2,
    });

    const keywordWallet = await api().get('/api/statistics?keyword=' + encodeURIComponent('tiền'));
    expect(keywordWallet.body.data).toEqual({
      totalIncome: '0.00',
      totalExpense: '130000.00',
      net: '-130000.00',
      totalWalletBalance: '3320000.00',
      transactionCount: 2,
    });
  });

  it('trả tổng bằng 0 khi không có giao dịch khớp bộ lọc và không làm lỗi', async () => {
    const response = await api().get('/api/statistics?keyword=khongtontai');
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      totalIncome: '0.00',
      totalExpense: '0.00',
      net: '0.00',
      totalWalletBalance: '3320000.00',
      transactionCount: 0,
    });

    const combinedEmpty = await api().get(
      `/api/statistics?categoryId=${categoryFood.id}&walletId=${walletBank.id}`,
    );
    expect(combinedEmpty.status).toBe(200);
    expect(combinedEmpty.body.data).toEqual({
      totalIncome: '0.00',
      totalExpense: '0.00',
      net: '0.00',
      totalWalletBalance: '3320000.00',
      transactionCount: 0,
    });
  });
});
