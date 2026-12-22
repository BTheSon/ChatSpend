import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TransactionsPage } from '../src/pages/TransactionsPage';
import type { Category, Transaction, Wallet } from '../src/types/api';
import { formatCurrency, todayLocalDate } from '../src/utils/format';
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
  note: 'Ăn trưa',
  createdAt: '2025-12-20T10:00:00.000Z',
  updatedAt: '2025-12-20T10:00:00.000Z',
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('TransactionsPage (US3)', () => {
  it('validate form: số tiền phải dương, ngày không ở tương lai và không gửi request', async () => {
    const user = userEvent.setup();
    let postCount = 0;

    installFetchMock(({ method, path }) => {
      if (method === 'GET' && path === '/wallets') {
        return { status: 200, body: { data: [walletA] } };
      }
      if (method === 'GET' && path === '/categories') {
        return { status: 200, body: { data: [expenseCategory, incomeCategory] } };
      }
      if (method === 'GET' && path === '/transactions') {
        return { status: 200, body: { data: [], meta: { page: 1, pageSize: 20, total: 0 } } };
      }
      if (method === 'POST' && path === '/transactions') {
        postCount += 1;
        return apiError(400, 'VALIDATION_ERROR', 'Dữ liệu không hợp lệ');
      }
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    renderWithRouter(<TransactionsPage />);
    await screen.findByText(/Chưa có giao dịch nào/);

    await user.click(screen.getByRole('button', { name: 'Thêm giao dịch' }));
    const form = screen.getByRole('heading', { name: 'Thêm giao dịch mới' }).closest('form')!;

    // Mặc định chỉ có danh mục Chi; đổi sang Thu thì chọn lại danh mục Lương.
    const categorySelect = within(form).getByLabelText('Danh mục') as HTMLSelectElement;
    expect(within(categorySelect).queryByText('Lương')).not.toBeInTheDocument();
    await user.selectOptions(within(form).getByLabelText('Loại giao dịch'), 'income');
    expect(within(within(form).getByLabelText('Danh mục')).getByText('Lương')).toBeInTheDocument();
    expect(categorySelect.value).toBe(incomeCategory.id);
    await user.selectOptions(within(form).getByLabelText('Loại giao dịch'), 'expense');

    // Số tiền rỗng/0 bị từ chối.
    await user.type(within(form).getByLabelText('Số tiền (₫)'), '0');
    await user.click(within(form).getByRole('button', { name: 'Lưu giao dịch' }));
    expect(
      await within(form).findByText('Số tiền phải lớn hơn 0, tối đa 2 chữ số thập phân'),
    ).toBeInTheDocument();

    // Ngày tương lai bị từ chối.
    await user.clear(within(form).getByLabelText('Số tiền (₫)'));
    await user.type(within(form).getByLabelText('Số tiền (₫)'), '100000');
    fireEvent.change(within(form).getByLabelText('Ngày giao dịch'), {
      target: { value: '2099-01-01' },
    });
    await user.click(within(form).getByRole('button', { name: 'Lưu giao dịch' }));

    expect(
      await within(form).findByText('Ngày giao dịch không được sau ngày hiện tại'),
    ).toBeInTheDocument();
    expect(postCount).toBe(0);
  });

  it('tạo giao dịch Chi, cập nhật số dư ví sau khi lưu mà không cần tải lại trang', async () => {
    const user = userEvent.setup();
    let transactions: Transaction[] = [];
    let walletBalance = '1000000.00';
    let postedBody: unknown = null;

    installFetchMock(({ method, path, body }) => {
      if (method === 'GET' && path === '/wallets') {
        return { status: 200, body: { data: [{ ...walletA, currentBalance: walletBalance }] } };
      }
      if (method === 'GET' && path === '/categories') {
        return { status: 200, body: { data: [expenseCategory, incomeCategory] } };
      }
      if (method === 'GET' && path === '/transactions') {
        return {
          status: 200,
          body: {
            data: transactions,
            meta: { page: 1, pageSize: 20, total: transactions.length },
          },
        };
      }
      if (method === 'POST' && path === '/transactions') {
        postedBody = body;
        walletBalance = '900000.00';
        transactions = [baseTransaction];
        return { status: 201, body: { data: baseTransaction } };
      }
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    renderWithRouter(<TransactionsPage />);
    await screen.findByText(/Chưa có giao dịch nào/);

    await user.click(screen.getByRole('button', { name: 'Thêm giao dịch' }));
    const form = screen.getByRole('heading', { name: 'Thêm giao dịch mới' }).closest('form')!;
    await user.type(within(form).getByLabelText('Số tiền (₫)'), '100.000');
    await user.type(within(form).getByLabelText('Ghi chú'), '  Ăn trưa  ');
    await user.click(within(form).getByRole('button', { name: 'Lưu giao dịch' }));

    await waitFor(() => {
      expect(postedBody).toEqual({
        type: 'expense',
        walletId: walletA.id,
        categoryId: expenseCategory.id,
        amount: '100000',
        transactionDate: todayLocalDate(),
        note: 'Ăn trưa',
      });
    });

    expect(await screen.findByText('Ăn trưa')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId(`wallet-balance-${walletA.id}`)).toHaveTextContent(
        formatCurrency('900000.00'),
      );
    });
    expect(screen.getByText(`-${formatCurrency('100000.00')}`)).toBeInTheDocument();
  });

  it('hiển thị lỗi từ API (ví dụ loại danh mục không khớp) và giữ form mở', async () => {
    const user = userEvent.setup();
    installFetchMock(({ method, path }) => {
      if (method === 'GET' && path === '/wallets') {
        return { status: 200, body: { data: [walletA] } };
      }
      if (method === 'GET' && path === '/categories') {
        return { status: 200, body: { data: [expenseCategory, incomeCategory] } };
      }
      if (method === 'GET' && path === '/transactions') {
        return { status: 200, body: { data: [], meta: { page: 1, pageSize: 20, total: 0 } } };
      }
      if (method === 'POST' && path === '/transactions') {
        return apiError(400, 'VALIDATION_ERROR', 'Loại danh mục không khớp với loại giao dịch');
      }
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    renderWithRouter(<TransactionsPage />);
    await screen.findByText(/Chưa có giao dịch nào/);

    await user.click(screen.getByRole('button', { name: 'Thêm giao dịch' }));
    const form = screen.getByRole('heading', { name: 'Thêm giao dịch mới' }).closest('form')!;
    await user.type(within(form).getByLabelText('Số tiền (₫)'), '100000');
    await user.click(within(form).getByRole('button', { name: 'Lưu giao dịch' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Loại danh mục không khớp với loại giao dịch',
    );
    expect(screen.getByRole('heading', { name: 'Thêm giao dịch mới' })).toBeInTheDocument();
  });

  it('sửa giao dịch và làm mới số dư ví sau khi cập nhật', async () => {
    const user = userEvent.setup();
    let transactions: Transaction[] = [baseTransaction];
    let walletBalance = '900000.00';
    let patchedBody: unknown = null;

    installFetchMock(({ method, path, body }) => {
      if (method === 'GET' && path === '/wallets') {
        return { status: 200, body: { data: [{ ...walletA, currentBalance: walletBalance }] } };
      }
      if (method === 'GET' && path === '/categories') {
        return { status: 200, body: { data: [expenseCategory, incomeCategory] } };
      }
      if (method === 'GET' && path === '/transactions') {
        return {
          status: 200,
          body: {
            data: transactions,
            meta: { page: 1, pageSize: 20, total: transactions.length },
          },
        };
      }
      if (method === 'PATCH' && path === `/transactions/${baseTransaction.id}`) {
        patchedBody = body;
        walletBalance = '850000.00';
        transactions = [{ ...baseTransaction, amount: '150000.00' }];
        return { status: 200, body: { data: transactions[0] } };
      }
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    renderWithRouter(<TransactionsPage />);
    await screen.findByText('Ăn trưa');

    await user.click(
      screen.getByRole('button', { name: `Sửa giao dịch Ăn trưa ${baseTransaction.transactionDate}` }),
    );
    expect(screen.getByRole('heading', { name: 'Sửa giao dịch' })).toBeInTheDocument();
    const amountInput = screen.getByLabelText('Số tiền (₫)');
    expect(amountInput).toHaveValue('100000.00');

    await user.clear(amountInput);
    await user.type(amountInput, '150.000');
    await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

    await waitFor(() => {
      expect(patchedBody).toEqual({
        type: 'expense',
        walletId: walletA.id,
        categoryId: expenseCategory.id,
        amount: '150000',
        transactionDate: '2025-12-20',
        note: 'Ăn trưa',
      });
    });
    await waitFor(() => {
      expect(screen.getByTestId(`wallet-balance-${walletA.id}`)).toHaveTextContent(
        formatCurrency('850000.00'),
      );
    });
    expect(screen.getByText(`-${formatCurrency('150000.00')}`)).toBeInTheDocument();
  });

  it('xóa giao dịch, làm mới danh sách và hoàn tác số dư ví', async () => {
    const user = userEvent.setup();
    let transactions: Transaction[] = [baseTransaction];
    let walletBalance = '900000.00';
    let deleteCalled = false;

    installFetchMock(({ method, path }) => {
      if (method === 'GET' && path === '/wallets') {
        return { status: 200, body: { data: [{ ...walletA, currentBalance: walletBalance }] } };
      }
      if (method === 'GET' && path === '/categories') {
        return { status: 200, body: { data: [expenseCategory, incomeCategory] } };
      }
      if (method === 'GET' && path === '/transactions') {
        return {
          status: 200,
          body: {
            data: transactions,
            meta: { page: 1, pageSize: 20, total: transactions.length },
          },
        };
      }
      if (method === 'DELETE' && path === `/transactions/${baseTransaction.id}`) {
        deleteCalled = true;
        transactions = [];
        walletBalance = '1000000.00';
        return { status: 204 };
      }
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    renderWithRouter(<TransactionsPage />);
    await screen.findByText('Ăn trưa');

    await user.click(
      screen.getByRole('button', { name: `Xóa giao dịch Ăn trưa ${baseTransaction.transactionDate}` }),
    );

    expect(await screen.findByText(/Chưa có giao dịch nào/)).toBeInTheDocument();
    expect(deleteCalled).toBe(true);
    await waitFor(() => {
      expect(screen.getByTestId(`wallet-balance-${walletA.id}`)).toHaveTextContent(
        formatCurrency('1000000.00'),
      );
    });
  });
});
