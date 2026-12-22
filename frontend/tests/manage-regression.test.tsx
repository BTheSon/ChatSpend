import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Category, FinancialSummary, Transaction, Wallet } from '../src/types/api';
import { formatCurrency } from '../src/utils/format';
import {
  apiError,
  apiList,
  apiOk,
  installFetchMock,
  renderApp,
} from './test-utils';

const walletA: Wallet = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Ví tiền mặt',
  type: 'cash',
  initialBalance: '1000000.00',
  currentBalance: '900000.00',
  createdAt: '2025-12-20T09:00:00.000Z',
  updatedAt: '2025-12-20T09:00:00.000Z',
};

const walletB: Wallet = {
  id: '22222222-2222-4222-8222-222222222222',
  name: 'Ngân hàng',
  type: 'bank',
  initialBalance: '500000.00',
  currentBalance: '-50000.00',
  createdAt: '2025-12-21T09:00:00.000Z',
  updatedAt: '2025-12-21T09:00:00.000Z',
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

const baseTransaction: Transaction = {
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
  note: 'Ăn trưa đặc biệt',
  createdAt: '2025-12-20T10:00:00.000Z',
  updatedAt: '2025-12-20T10:00:00.000Z',
};

const summary: FinancialSummary = {
  totalIncome: '2000000.00',
  totalExpense: '180000.00',
  net: '1820000.00',
  totalWalletBalance: '850000.00',
  transactionCount: 4,
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Regression đợt 001 dưới /manage/* (US4)', () => {
  it('/manage/accounts: hiển thị số dư dẫn xuất, tạo ví qua POST và dữ liệu còn nguyên khi render lại', async () => {
    let wallets: Wallet[] = [walletA, walletB];
    let postedBody: unknown = null;

    installFetchMock(({ method, path, body }) => {
      if (method === 'GET' && path === '/wallets') return apiList(wallets);
      if (method === 'POST' && path === '/wallets') {
        postedBody = body;
        const created: Wallet = {
          ...walletA,
          id: '99999999-9999-4999-8999-999999999999',
          name: (body as { name: string }).name,
          initialBalance: '100000.00',
          currentBalance: '100000.00',
        };
        wallets = [...wallets, created];
        return apiOk(created, 201);
      }
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    const user = userEvent.setup();
    const { unmount } = renderApp({ route: '/manage/accounts' });

    expect(await screen.findByRole('heading', { name: 'Quản lý ví tiền' })).toBeInTheDocument();
    expect(await screen.findByText('Ví tiền mặt')).toBeInTheDocument();
    expect(screen.getByText('Ngân hàng')).toBeInTheDocument();
    expect(screen.getByText(formatCurrency('900000.00'))).toBeInTheDocument();
    expect(screen.getByText(formatCurrency('-50000.00'))).toBeInTheDocument();
    expect(screen.getByText(formatCurrency('850000.00'))).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Quay lại Chat/ })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Thêm ví' }));
    await user.type(screen.getByLabelText('Tên ví'), 'Ví tiết kiệm');
    await user.type(screen.getByLabelText('Số dư ban đầu (₫)'), '100.000');
    await user.click(screen.getByRole('button', { name: 'Lưu ví' }));

    await waitFor(() => {
      expect(postedBody).toEqual({
        name: 'Ví tiết kiệm',
        type: 'cash',
        initialBalance: '100000',
      });
    });
    expect(await screen.findByText('Ví tiết kiệm')).toBeInTheDocument();

    // Render lại từ đầu với cùng dữ liệu backend giả lập: ví mới vẫn còn.
    unmount();
    renderApp({ route: '/manage/accounts' });
    expect(await screen.findByText('Ví tiết kiệm')).toBeInTheDocument();
  });

  it('/manage/categories: hiển thị/lọc theo query type và tạo danh mục qua POST', async () => {
    let categories: Category[] = [expenseCategory, incomeCategory];
    const requestedTypes: Array<string | null> = [];
    let postedBody: unknown = null;

    installFetchMock(({ method, path, query, body }) => {
      if (method === 'GET' && path === '/categories') {
        const type = query.get('type');
        requestedTypes.push(type);
        return apiList(
          type ? categories.filter((category) => category.type === type) : categories,
        );
      }
      if (method === 'POST' && path === '/categories') {
        postedBody = body;
        const created: Category = {
          ...expenseCategory,
          id: '88888888-8888-4888-8888-888888888888',
          name: (body as { name: string }).name,
        };
        categories = [...categories, created];
        return apiOk(created, 201);
      }
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    const user = userEvent.setup();
    renderApp({ route: '/manage/categories' });

    expect(
      await screen.findByRole('heading', { name: 'Quản lý danh mục thu chi' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Ăn uống')).toBeInTheDocument();
    expect(screen.getByText('Lương')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Lọc theo loại'), 'income');
    await waitFor(() => expect(screen.queryByText('Ăn uống')).not.toBeInTheDocument());
    expect(screen.getByText('Lương')).toBeInTheDocument();
    expect(requestedTypes).toContain('income');

    await user.selectOptions(screen.getByLabelText('Lọc theo loại'), 'all');
    await screen.findByText('Ăn uống');
    await user.click(screen.getByRole('button', { name: 'Thêm danh mục' }));
    await user.type(screen.getByLabelText('Tên danh mục'), 'Giải trí');
    await user.click(screen.getByRole('button', { name: 'Lưu danh mục' }));

    await waitFor(() => {
      expect(postedBody).toEqual({
        name: 'Giải trí',
        type: 'expense',
        icon: 'utensils',
        color: '#F97316',
      });
    });
    expect(await screen.findByText('Giải trí')).toBeInTheDocument();
  });

  it('/manage/transactions: tìm kiếm/lọc, phân trang và số dư ví dẫn xuất vẫn hoạt động', async () => {
    const transactions: Transaction[] = Array.from({ length: 22 }, (_, index) => ({
      ...baseTransaction,
      id: `tx-${index + 1}`,
      note: index === 0 ? 'Ăn trưa đặc biệt' : `Giao dịch ${index + 1}`,
      transactionDate: `2025-12-${String(22 - index).padStart(2, '0')}`,
    }));
    const listQueries: URLSearchParams[] = [];

    installFetchMock(({ method, path, query }) => {
      if (method === 'GET' && path === '/wallets') {
        return apiList([
          { ...walletA, currentBalance: '850000.00' },
          walletB,
        ]);
      }
      if (method === 'GET' && path === '/categories') {
        return apiList([expenseCategory, incomeCategory]);
      }
      if (method === 'GET' && path === '/transactions') {
        const params = new URLSearchParams(query);
        listQueries.push(params);
        const page = Number(params.get('page') ?? '1');
        const pageSize = Number(params.get('pageSize') ?? '20');
        const keyword = params.get('keyword')?.toLocaleLowerCase('vi') ?? '';
        const categoryId = params.get('categoryId') ?? '';
        const walletId = params.get('walletId') ?? '';
        const filtered = transactions.filter((transaction) => {
          const keywordMatch =
            !keyword ||
            [transaction.note ?? '', transaction.category.name, transaction.wallet.name]
              .join(' ')
              .toLocaleLowerCase('vi')
              .includes(keyword);
          const categoryMatch = !categoryId || transaction.category.id === categoryId;
          const walletMatch = !walletId || transaction.wallet.id === walletId;
          return keywordMatch && categoryMatch && walletMatch;
        });
        const start = (page - 1) * pageSize;
        return apiList(filtered.slice(start, start + pageSize), {
          page,
          pageSize,
          total: filtered.length,
        });
      }
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    const user = userEvent.setup();
    renderApp({ route: '/manage/transactions' });

    expect(
      await screen.findByRole('heading', { name: 'Quản lý giao dịch' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Ăn trưa đặc biệt')).toBeInTheDocument();
    expect(screen.getByTestId(`wallet-balance-${walletA.id}`)).toHaveTextContent('850.000');
    expect(screen.getByTestId(`wallet-balance-${walletB.id}`)).toHaveTextContent('-50.000');
    expect(screen.getByText(/Hiển thị 1–20 \/ 22 giao dịch/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Trang sau' }));
    expect(await screen.findByText('Giao dịch 22')).toBeInTheDocument();
    expect(screen.getByText(/Hiển thị 21–22 \/ 22 giao dịch/)).toBeInTheDocument();
    expect(listQueries.some((query) => query.get('page') === '2')).toBe(true);

    await user.type(screen.getByLabelText('Từ khóa'), 'đặc biệt');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Danh mục' }), expenseCategory.id);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Ví' }), walletA.id);
    await user.click(screen.getByRole('button', { name: 'Áp dụng bộ lọc' }));

    expect(await screen.findByText('Ăn trưa đặc biệt')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByText('Giao dịch 22')).not.toBeInTheDocument();
    });
    const filteredQuery = listQueries[listQueries.length - 1];
    expect(filteredQuery.get('keyword')).toBe('đặc biệt');
    expect(filteredQuery.get('categoryId')).toBe(expenseCategory.id);
    expect(filteredQuery.get('walletId')).toBe(walletA.id);
    expect(filteredQuery.get('page')).toBe('1');
  });

  it('/manage/dashboard: hiển thị tổng hợp, lọc theo điều kiện và trạng thái không có kết quả', async () => {
    const statisticsQueries: URLSearchParams[] = [];
    const emptySummary: FinancialSummary = {
      totalIncome: '0.00',
      totalExpense: '0.00',
      net: '0.00',
      totalWalletBalance: '850000.00',
      transactionCount: 0,
    };

    installFetchMock(({ method, path, query }) => {
      if (method === 'GET' && path === '/wallets') return apiList([walletA]);
      if (method === 'GET' && path === '/categories') {
        return apiList([expenseCategory, incomeCategory]);
      }
      if (method === 'GET' && path === '/statistics') {
        const params = new URLSearchParams(query);
        statisticsQueries.push(params);
        if (params.get('keyword') === 'khong-co') return apiOk(emptySummary);
        return apiOk(summary);
      }
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    const user = userEvent.setup();
    renderApp({ route: '/manage/dashboard' });

    expect(
      await screen.findByRole('heading', { name: 'Thống kê tài chính' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Tổng thu')).toBeInTheDocument();
    expect(screen.getByText(formatCurrency(summary.totalIncome))).toBeInTheDocument();
    expect(screen.getByText(formatCurrency(summary.totalExpense))).toBeInTheDocument();
    expect(screen.getByText(formatCurrency(summary.net))).toBeInTheDocument();
    expect(screen.getByText(formatCurrency(summary.totalWalletBalance))).toBeInTheDocument();
    expect(screen.getByText('Số dư hiện tại từng ví')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Từ khóa'), 'khong-co');
    fireEvent.change(screen.getByLabelText('Từ ngày'), { target: { value: '2025-12-01' } });
    await user.click(screen.getByRole('button', { name: 'Áp dụng bộ lọc' }));

    await waitFor(() => expect(statisticsQueries).toHaveLength(2));
    expect(statisticsQueries[1].get('keyword')).toBe('khong-co');
    expect(statisticsQueries[1].get('from')).toBe('2025-12-01');
    expect(
      await screen.findByText(/Không có giao dịch nào khớp bộ lọc hiện tại/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Số giao dịch khớp bộ lọc:/).closest('.statistics-detail-row'),
    ).toHaveTextContent('0');
  });

  it('hiển thị trạng thái rỗng của danh mục dưới shell /manage/categories', async () => {
    installFetchMock(({ method, path }) => {
      if (method === 'GET' && path === '/categories') return apiList([]);
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    renderApp({ route: '/manage/categories' });

    expect(
      await screen.findByText(/Chưa có danh mục nào\. Hãy tạo danh mục đầu tiên/),
    ).toBeInTheDocument();
    const sidebar = screen.getByRole('complementary', { name: 'Thanh bên ChatSpend' });
    expect(within(sidebar).getByRole('link', { name: 'Danh mục' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: /Quay lại Chat/ })).toBeInTheDocument();
  });

  it('hiển thị lỗi API của trang quản lý trong shell mà không làm mất sidebar/link quay lại', async () => {
    installFetchMock(({ method, path }) => {
      if (method === 'GET' && path === '/wallets') {
        return apiError(500, 'INTERNAL_ERROR', 'Lỗi tải ví từ máy chủ');
      }
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    renderApp({ route: '/manage/accounts' });

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Lỗi tải ví từ máy chủ');
    expect(screen.getByRole('heading', { name: 'Quản lý ví tiền' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Quay lại Chat/ })).toBeInTheDocument();
  });
});
