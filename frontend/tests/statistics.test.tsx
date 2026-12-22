import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StatisticsPage } from '../src/pages/StatisticsPage';
import { TransactionsPage } from '../src/pages/TransactionsPage';
import type {
  Category,
  FinancialSummary,
  Transaction,
  Wallet,
} from '../src/types/api';
import { formatCurrency } from '../src/utils/format';
import { apiError, installFetchMock, renderWithRouter } from './test-utils';

const walletA: Wallet = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Tiền mặt',
  type: 'cash',
  initialBalance: '1000000.00',
  currentBalance: '1000000.00',
  createdAt: '2025-12-20T09:00:00.000Z',
  updatedAt: '2025-12-20T09:00:00.000Z',
};

const expenseCategory: Category = {
  id: '33333333-3333-4333-8333-333333333333',
  name: 'Ăn uống',
  type: 'expense',
  icon: 'utensils',
  color: '#F97316',
  createdAt: '2025-12-20T09:00:00.000Z',
  updatedAt: '2025-12-20T09:00:00.000Z',
};

const incomeCategory: Category = {
  id: '44444444-4444-4444-8444-444444444444',
  name: 'Lương',
  type: 'income',
  icon: 'wallet',
  color: '#22C55E',
  createdAt: '2025-12-20T09:00:00.000Z',
  updatedAt: '2025-12-20T09:00:00.000Z',
};

const initialSummary: FinancialSummary = {
  totalIncome: '2000000.00',
  totalExpense: '180000.00',
  net: '1820000.00',
  totalWalletBalance: '3320000.00',
  transactionCount: 4,
};

const transactionA: Transaction = {
  id: '55555555-5555-4555-8555-555555555555',
  wallet: { id: walletA.id, name: walletA.name, type: walletA.type },
  category: {
    id: expenseCategory.id,
    name: expenseCategory.name,
    type: expenseCategory.type,
    icon: expenseCategory.icon,
    color: expenseCategory.color,
  },
  type: 'expense',
  amount: '100000.00',
  transactionDate: '2025-12-20',
  note: 'Giao dịch đầu',
  createdAt: '2025-12-20T10:00:00.000Z',
  updatedAt: '2025-12-20T10:00:00.000Z',
};

const transactionB: Transaction = {
  ...transactionA,
  id: '66666666-6666-4666-8666-666666666666',
  note: 'Giao dịch trang hai',
  transactionDate: '2025-12-10',
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('StatisticsPage (US4)', () => {
  it('hiển thị đầy đủ 4 thẻ tổng hợp và số giao dịch', async () => {
    installFetchMock(({ method, path }) => {
      if (method === 'GET' && path === '/wallets') {
        return { status: 200, body: { data: [walletA] } };
      }
      if (method === 'GET' && path === '/categories') {
        return { status: 200, body: { data: [expenseCategory, incomeCategory] } };
      }
      if (method === 'GET' && path === '/statistics') {
        return { status: 200, body: { data: initialSummary } };
      }
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    renderWithRouter(<StatisticsPage />);

    expect(await screen.findByText('Tổng thu')).toBeInTheDocument();
    expect(screen.getByText('Tổng chi')).toBeInTheDocument();
    expect(screen.getByText('Chênh lệch thu chi')).toBeInTheDocument();
    expect(screen.getByText('Tổng số dư ví')).toBeInTheDocument();
    expect(screen.getByText(formatCurrency(initialSummary.totalIncome))).toBeInTheDocument();
    expect(screen.getByText(formatCurrency(initialSummary.totalExpense))).toBeInTheDocument();
    expect(screen.getByText(formatCurrency(initialSummary.net))).toBeInTheDocument();
    expect(
      screen.getByText(formatCurrency(initialSummary.totalWalletBalance)),
    ).toBeInTheDocument();
    expect(screen.getByText(/Số giao dịch khớp bộ lọc:/).closest('.statistics-detail-row')).toHaveTextContent(
      '4',
    );
  });

  it('áp dụng bộ lọc kết hợp và cập nhật tổng theo tập giao dịch đã lọc', async () => {
    const user = userEvent.setup();
    const statisticsQueries: URLSearchParams[] = [];

    installFetchMock(({ method, path, query }) => {
      if (method === 'GET' && path === '/wallets') {
        return { status: 200, body: { data: [walletA] } };
      }
      if (method === 'GET' && path === '/categories') {
        return { status: 200, body: { data: [expenseCategory, incomeCategory] } };
      }
      if (method === 'GET' && path === '/statistics') {
        const params = new URLSearchParams(query);
        statisticsQueries.push(params);
        if (params.get('keyword') === 'ăn') {
          return {
            status: 200,
            body: {
              data: {
                totalIncome: '0.00',
                totalExpense: '130000.00',
                net: '-130000.00',
                totalWalletBalance: '3320000.00',
                transactionCount: 2,
              },
            },
          };
        }
        return { status: 200, body: { data: initialSummary } };
      }
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    renderWithRouter(<StatisticsPage />);
    await screen.findByText('Tổng thu');
    expect(statisticsQueries).toHaveLength(1);

    await user.type(screen.getByLabelText('Từ khóa'), '  ăn  ');
    fireEvent.change(screen.getByLabelText('Từ ngày'), { target: { value: '2025-12-01' } });
    fireEvent.change(screen.getByLabelText('Đến ngày'), { target: { value: '2025-12-31' } });
    await user.selectOptions(screen.getByLabelText('Danh mục'), expenseCategory.id);
    await user.selectOptions(screen.getByLabelText('Ví'), walletA.id);
    await user.click(screen.getByRole('button', { name: 'Áp dụng bộ lọc' }));

    await waitFor(() => {
      expect(statisticsQueries).toHaveLength(2);
    });
    const applied = statisticsQueries[1];
    expect(applied.get('keyword')).toBe('ăn');
    expect(applied.get('from')).toBe('2025-12-01');
    expect(applied.get('to')).toBe('2025-12-31');
    expect(applied.get('categoryId')).toBe(expenseCategory.id);
    expect(applied.get('walletId')).toBe(walletA.id);

    expect(await screen.findByText(formatCurrency('-130000.00'))).toBeInTheDocument();
    expect(screen.getByText(/Số giao dịch khớp bộ lọc:/).closest('.statistics-detail-row')).toHaveTextContent(
      '2',
    );
    // Tổng số dư ví không phụ thuộc bộ lọc.
    expect(
      screen.getByText(formatCurrency(initialSummary.totalWalletBalance)),
    ).toBeInTheDocument();

    // Xóa bộ lọc gọi lại API không kèm điều kiện.
    await user.click(screen.getByRole('button', { name: 'Xóa bộ lọc' }));
    await waitFor(() => {
      expect(statisticsQueries).toHaveLength(3);
    });
    expect(statisticsQueries[2].toString()).toBe('');
  });

  it('chặn khoảng ngày ngược ngay trên form và không gọi thêm API thống kê', async () => {
    const user = userEvent.setup();
    let statisticsCallCount = 0;

    installFetchMock(({ method, path }) => {
      if (method === 'GET' && path === '/wallets') {
        return { status: 200, body: { data: [walletA] } };
      }
      if (method === 'GET' && path === '/categories') {
        return { status: 200, body: { data: [expenseCategory, incomeCategory] } };
      }
      if (method === 'GET' && path === '/statistics') {
        statisticsCallCount += 1;
        return { status: 200, body: { data: initialSummary } };
      }
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    renderWithRouter(<StatisticsPage />);
    await screen.findByText('Tổng thu');

    fireEvent.change(screen.getByLabelText('Từ ngày'), { target: { value: '2025-12-31' } });
    fireEvent.change(screen.getByLabelText('Đến ngày'), { target: { value: '2025-12-01' } });
    await user.click(screen.getByRole('button', { name: 'Áp dụng bộ lọc' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Ngày bắt đầu không được sau ngày kết thúc',
    );
    expect(statisticsCallCount).toBe(1);
  });

  it('hiển thị tổng bằng 0 và thông báo rỗng khi không có giao dịch khớp bộ lọc', async () => {
    installFetchMock(({ method, path }) => {
      if (method === 'GET' && path === '/wallets') {
        return { status: 200, body: { data: [walletA] } };
      }
      if (method === 'GET' && path === '/categories') {
        return { status: 200, body: { data: [expenseCategory, incomeCategory] } };
      }
      if (method === 'GET' && path === '/statistics') {
        return {
          status: 200,
          body: {
            data: {
              totalIncome: '0.00',
              totalExpense: '0.00',
              net: '0.00',
              totalWalletBalance: '3320000.00',
              transactionCount: 0,
            },
          },
        };
      }
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    renderWithRouter(<StatisticsPage />);

    expect(
      await screen.findByText(/Không có giao dịch nào khớp bộ lọc hiện tại/),
    ).toBeInTheDocument();
    expect(screen.getAllByText(formatCurrency('0.00'))).toHaveLength(3);
    expect(
      screen.getByText(formatCurrency(initialSummary.totalWalletBalance)),
    ).toBeInTheDocument();
  });

  it('hiển thị lỗi khi tải thống kê thất bại', async () => {
    installFetchMock(({ method, path }) => {
      if (method === 'GET' && path === '/wallets') {
        return { status: 200, body: { data: [walletA] } };
      }
      if (method === 'GET' && path === '/categories') {
        return { status: 200, body: { data: [expenseCategory, incomeCategory] } };
      }
      if (method === 'GET' && path === '/statistics') {
        return apiError(500, 'INTERNAL_ERROR', 'Không thể tải thống kê');
      }
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    renderWithRouter(<StatisticsPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Không thể tải thống kê');
  });
});

describe('TransactionsPage filters & pagination (US4)', () => {
  function installTransactionMock(options: { emptyOnKeyword?: string } = {}) {
    const requests: URLSearchParams[] = [];
    let walletBalance = '1000000.00';

    const fetchMock = installFetchMock(({ method, path, query }) => {
      if (method === 'GET' && path === '/wallets') {
        return { status: 200, body: { data: [{ ...walletA, currentBalance: walletBalance }] } };
      }
      if (method === 'GET' && path === '/categories') {
        return { status: 200, body: { data: [expenseCategory, incomeCategory] } };
      }
      if (method === 'GET' && path === '/transactions') {
        const params = new URLSearchParams(query);
        requests.push(params);
        const keyword = params.get('keyword');
        const page = Number(params.get('page') ?? '1');
        if (options.emptyOnKeyword && keyword === options.emptyOnKeyword) {
          return {
            status: 200,
            body: { data: [], meta: { page, pageSize: 20, total: 0 } },
          };
        }
        if (keyword) {
          return {
            status: 200,
            body: {
              data: [transactionB],
              meta: { page: 1, pageSize: 20, total: 1 },
            },
          };
        }
        if (page === 2) {
          return {
            status: 200,
            body: {
              data: [transactionB],
              meta: { page: 2, pageSize: 20, total: 25 },
            },
          };
        }
        return {
          status: 200,
          body: {
            data: [transactionA],
            meta: { page: 1, pageSize: 20, total: 25 },
          },
        };
      }
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    return { fetchMock, requests };
  }

  it('áp dụng bộ lọc, phân trang và hiển thị meta chính xác', async () => {
    const user = userEvent.setup();
    const { requests } = installTransactionMock();

    renderWithRouter(<TransactionsPage />);
    expect(await screen.findByText('Giao dịch đầu')).toBeInTheDocument();
    expect(requests[0].get('page')).toBe('1');
    expect(requests[0].get('pageSize')).toBe('20');
    expect(screen.getByText('Hiển thị 1–20 / 25 giao dịch')).toBeInTheDocument();
    expect(screen.getByText('Trang 1 / 2')).toBeInTheDocument();

    // Lọc theo từ khóa + ví: trang quay về 1 và query có đủ tham số.
    await user.type(screen.getByLabelText('Từ khóa'), 'ăn');
    await user.selectOptions(screen.getByLabelText('Ví'), walletA.id);
    await user.click(screen.getByRole('button', { name: 'Áp dụng bộ lọc' }));

    await waitFor(() => {
      expect(requests.length).toBeGreaterThanOrEqual(2);
    });
    const filteredRequest = requests[requests.length - 1];
    expect(filteredRequest.get('keyword')).toBe('ăn');
    expect(filteredRequest.get('walletId')).toBe(walletA.id);
    expect(filteredRequest.get('page')).toBe('1');
    expect(await screen.findByText('Giao dịch trang hai')).toBeInTheDocument();

    // Xóa bộ lọc để trở lại danh sách 25 giao dịch và bấm sang trang 2.
    await user.click(screen.getByRole('button', { name: 'Xóa bộ lọc' }));
    await screen.findByText('Giao dịch đầu');
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Trang sau' })).toBeEnabled();
    });

    await user.click(screen.getByRole('button', { name: 'Trang sau' }));

    expect(await screen.findByText('Giao dịch trang hai')).toBeInTheDocument();
    const pageTwoRequest = requests[requests.length - 1];
    expect(pageTwoRequest.get('page')).toBe('2');
    expect(screen.getByText('Trang 2 / 2')).toBeInTheDocument();
    expect(screen.getByText('Hiển thị 21–25 / 25 giao dịch')).toBeInTheDocument();
  });

  it('hiển thị thông báo không có kết quả khi bộ lọc không khớp giao dịch nào', async () => {
    const user = userEvent.setup();
    installTransactionMock({ emptyOnKeyword: 'khongco' });

    renderWithRouter(<TransactionsPage />);
    await screen.findByText('Giao dịch đầu');

    await user.type(screen.getByLabelText('Từ khóa'), 'khongco');
    await user.click(screen.getByRole('button', { name: 'Áp dụng bộ lọc' }));

    expect(
      await screen.findByText('Không có giao dịch nào khớp bộ lọc hiện tại.'),
    ).toBeInTheDocument();
    expect(screen.getByText('0 giao dịch')).toBeInTheDocument();
  });

  it('hiển thị lỗi khi tải danh sách giao dịch thất bại', async () => {
    installFetchMock(({ method, path }) => {
      if (method === 'GET' && path === '/wallets') {
        return { status: 200, body: { data: [walletA] } };
      }
      if (method === 'GET' && path === '/categories') {
        return { status: 200, body: { data: [expenseCategory, incomeCategory] } };
      }
      if (method === 'GET' && path === '/transactions') {
        return apiError(500, 'INTERNAL_ERROR', 'Không thể tải giao dịch');
      }
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    renderWithRouter(<TransactionsPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Không thể tải giao dịch');
  });
});
