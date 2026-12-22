import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Category, Transaction, Wallet } from '../src/types/api';
import { todayLocalDate } from '../src/utils/format';
import {
  apiError,
  apiList,
  apiOk,
  installFetchMock,
  renderApp,
  type MockResponse,
} from './test-utils';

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

const createdTransaction: Transaction = {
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
  amount: '50000.00',
  transactionDate: '2025-12-20',
  note: 'Ăn trưa',
  createdAt: '2025-12-20T10:00:00.000Z',
  updatedAt: '2025-12-20T10:00:00.000Z',
};

afterEach(() => {
  vi.unstubAllGlobals();
});

function mockModalApis(overrides?: {
  post?: (body: unknown) => MockResponse | Promise<MockResponse>;
}) {
  const requests: Array<{ method: string; path: string; body: unknown }> = [];
  const fetchMock = installFetchMock(async ({ method, path, body }) => {
    requests.push({ method, path, body });
    if (method === 'GET' && path === '/wallets') return apiList([walletA]);
    if (method === 'GET' && path === '/categories') {
      return apiList([expenseCategory, incomeCategory]);
    }
    if (method === 'GET' && path === '/transactions') {
      return apiList([], { page: 1, pageSize: 20, total: 0 });
    }
    if (method === 'GET' && path === '/statistics') {
      return apiOk({
        totalIncome: '0.00',
        totalExpense: '0.00',
        net: '0.00',
        totalWalletBalance: '1000000.00',
        transactionCount: 0,
      });
    }
    if (method === 'POST' && path === '/transactions') {
      if (overrides?.post) return overrides.post(body);
      return apiOk(createdTransaction, 201);
    }
    throw new Error(`Unexpected request ${method} ${path}`);
  });
  return { fetchMock, requests };
}

function getDialog() {
  return screen.getByRole('dialog', { name: 'Nhập giao dịch thủ công' });
}

async function openModal() {
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: /Nhập thủ công/ }));
  const dialog = await screen.findByRole('dialog', { name: 'Nhập giao dịch thủ công' });
  await within(dialog).findByRole('heading', { name: 'Thêm giao dịch mới' });
  return { user, dialog };
}

describe('ManualTransactionModal (US3)', () => {
  it('mở từ chat, nạp ví/danh mục qua API và hiển thị đủ trường TransactionForm', async () => {
    const { requests } = mockModalApis();
    const user = userEvent.setup();
    renderApp({ route: '/' });

    await user.click(screen.getByRole('button', { name: /Nhập thủ công/ }));

    const dialog = await screen.findByRole('dialog', { name: 'Nhập giao dịch thủ công' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(await within(dialog).findByRole('heading', { name: 'Thêm giao dịch mới' })).toBeInTheDocument();

    const walletSelect = within(dialog).getByLabelText('Ví thực hiện') as HTMLSelectElement;
    const categorySelect = within(dialog).getByLabelText('Danh mục') as HTMLSelectElement;
    expect(within(walletSelect).getByText('Tiền mặt')).toBeInTheDocument();
    expect(within(categorySelect).getByText('Ăn uống')).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Loại giao dịch')).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Số tiền (₫)')).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Ngày giao dịch')).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Ghi chú')).toBeInTheDocument();

    expect(requests.filter((request) => request.path === '/wallets')).toHaveLength(1);
    expect(requests.filter((request) => request.path === '/categories')).toHaveLength(1);
  });

  it('gửi hợp lệ gọi POST /transactions, đóng modal, hiện thông báo thành công và giữ hội thoại', async () => {
    const { requests } = mockModalApis();
    const user = userEvent.setup();
    renderApp({ route: '/' });

    const textbox = screen.getByRole('textbox', { name: 'Nội dung tin nhắn' });
    await user.type(textbox, 'giữ hội thoại');
    await user.click(screen.getByRole('button', { name: 'Gửi' }));

    await user.click(screen.getByRole('button', { name: /Nhập thủ công/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Nhập giao dịch thủ công' });
    await within(dialog).findByRole('heading', { name: 'Thêm giao dịch mới' });

    await user.type(within(dialog).getByLabelText('Số tiền (₫)'), '50000');
    await user.type(within(dialog).getByLabelText('Ghi chú'), '  Ăn trưa  ');
    await user.click(within(dialog).getByRole('button', { name: 'Lưu giao dịch' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(screen.getByRole('status')).toHaveTextContent(/thêm giao dịch.*thành công/i);

    const postRequests = requests.filter((request) => request.method === 'POST');
    expect(postRequests).toHaveLength(1);
    expect(postRequests[0].body).toEqual({
      type: 'expense',
      walletId: walletA.id,
      categoryId: expenseCategory.id,
      amount: '50000',
      transactionDate: todayLocalDate(),
      note: 'Ăn trưa',
    });
    expect(screen.getByText('giữ hội thoại')).toBeInTheDocument();
  });

  it('nạp lại ví/danh mục mỗi lần mở modal', async () => {
    const { requests } = mockModalApis();
    const user = userEvent.setup();
    renderApp({ route: '/' });

    const { dialog } = await openModal();
    await user.click(within(dialog).getByRole('button', { name: 'Hủy' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: /Nhập thủ công/ }));
    await screen.findByRole('dialog', { name: 'Nhập giao dịch thủ công' });
    await screen.findByRole('heading', { name: 'Thêm giao dịch mới' });

    expect(requests.filter((request) => request.path === '/wallets')).toHaveLength(2);
    expect(requests.filter((request) => request.path === '/categories')).toHaveLength(2);
  });

  it('lỗi validate Zod giữ modal mở và không gửi POST', async () => {
    const { requests } = mockModalApis();
    renderApp({ route: '/' });
    const { user, dialog } = await openModal();

    await user.type(within(dialog).getByLabelText('Số tiền (₫)'), '0');
    await user.click(within(dialog).getByRole('button', { name: 'Lưu giao dịch' }));

    expect(
      await within(dialog).findByText('Số tiền phải lớn hơn 0, tối đa 2 chữ số thập phân'),
    ).toBeInTheDocument();
    expect(getDialog()).toBeInTheDocument();
    expect(requests.filter((request) => request.method === 'POST')).toHaveLength(0);
  });

  it('lỗi API giữ modal mở, hiển thị role=alert và giữ dữ liệu đang nhập', async () => {
    mockModalApis({
      post: () => apiError(400, 'VALIDATION_ERROR', 'Số tiền không hợp lệ từ máy chủ'),
    });
    renderApp({ route: '/' });
    const { user, dialog } = await openModal();

    const amountInput = within(dialog).getByLabelText('Số tiền (₫)');
    const noteInput = within(dialog).getByLabelText('Ghi chú');
    await user.type(amountInput, '50000');
    await user.type(noteInput, 'Giữ nguyên nội dung');
    await user.click(within(dialog).getByRole('button', { name: 'Lưu giao dịch' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Số tiền không hợp lệ từ máy chủ',
    );
    expect(getDialog()).toBeInTheDocument();
    expect(amountInput).toHaveValue('50000');
    expect(noteInput).toHaveValue('Giữ nguyên nội dung');
  });

  it('lỗi tải ví/danh mục ban đầu hiển thị alert trong modal và vẫn đóng được', async () => {
    installFetchMock(({ method, path }) => {
      if (method === 'GET' && path === '/wallets') {
        return apiError(500, 'INTERNAL_ERROR', 'Không tải được danh sách ví');
      }
      if (method === 'GET' && path === '/categories') {
        return apiList([expenseCategory, incomeCategory]);
      }
      throw new Error(`Unexpected request ${method} ${path}`);
    });
    renderApp({ route: '/' });
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: /Nhập thủ công/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Nhập giao dịch thủ công' });

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Không tải được danh sách ví',
    );
    expect(within(dialog).queryByRole('heading', { name: 'Thêm giao dịch mới' })).not.toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Đóng hộp thoại' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('Hủy/X/Escape/backdrop đóng modal không POST, không reset chat và trả focus về nút mở', async () => {
    const { requests } = mockModalApis();
    const user = userEvent.setup();
    renderApp({ route: '/' });

    const textbox = screen.getByRole('textbox', { name: 'Nội dung tin nhắn' });
    await user.type(textbox, 'còn nguyên');
    await user.click(screen.getByRole('button', { name: 'Gửi' }));
    const manualButton = screen.getByRole('button', { name: /Nhập thủ công/ });

    // Hủy qua nút Hủy của TransactionForm và kiểm tra focus trở về nút mở modal.
    const first = await openModal();
    await first.user.click(within(first.dialog).getByRole('button', { name: 'Hủy' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(manualButton).toHaveFocus());

    // Escape.
    const second = await openModal();
    await second.user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Nút X.
    const third = await openModal();
    await third.user.click(
      within(third.dialog).getByRole('button', { name: 'Đóng hộp thoại' }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Click backdrop.
    const fourth = await openModal();
    fireEvent.click(document.querySelector('.modal-backdrop')!);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    expect(fourth.dialog).not.toBeInTheDocument();
    expect(screen.getByText('còn nguyên')).toBeInTheDocument();
    expect(requests.filter((request) => request.method === 'POST')).toHaveLength(0);
  });

  it('không đóng modal bằng Escape/backdrop khi đang gửi giao dịch', async () => {
    let resolvePost: (response: MockResponse) => void = () => undefined;
    const pendingPost = new Promise<MockResponse>((resolve) => {
      resolvePost = resolve;
    });
    mockModalApis({ post: () => pendingPost });
    renderApp({ route: '/' });
    const { user, dialog } = await openModal();

    await user.type(within(dialog).getByLabelText('Số tiền (₫)'), '50000');
    await user.click(within(dialog).getByRole('button', { name: 'Lưu giao dịch' }));

    expect(
      await within(dialog).findByRole('button', { name: 'Đang lưu...' }),
    ).toBeDisabled();
    await user.keyboard('{Escape}');
    fireEvent.click(document.querySelector('.modal-backdrop')!);
    expect(screen.getByRole('dialog', { name: 'Nhập giao dịch thủ công' })).toBeInTheDocument();

    resolvePost(apiOk(createdTransaction, 201));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('mở từ trang quản lý và tự làm mới danh sách giao dịch + số dư ví sau khi tạo', async () => {
    let walletBalance = '1000000.00';
    let transactions: Transaction[] = [];
    let postedBody: unknown = null;
    installFetchMock(({ method, path, body }) => {
      if (method === 'GET' && path === '/wallets') {
        return apiList([{ ...walletA, currentBalance: walletBalance }]);
      }
      if (method === 'GET' && path === '/categories') {
        return apiList([expenseCategory, incomeCategory]);
      }
      if (method === 'GET' && path === '/transactions') {
        return apiList(transactions, {
          page: 1,
          pageSize: 20,
          total: transactions.length,
        });
      }
      if (method === 'POST' && path === '/transactions') {
        postedBody = body;
        walletBalance = '950000.00';
        transactions = [{ ...createdTransaction, note: 'Ăn tối' }];
        return apiOk({ ...createdTransaction, note: 'Ăn tối' }, 201);
      }
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    const user = userEvent.setup();
    renderApp({ route: '/manage/transactions' });

    await screen.findByText(/Chưa có giao dịch nào/);
    expect(screen.getByTestId(`wallet-balance-${walletA.id}`)).toHaveTextContent('1.000.000');

    const { dialog } = await openModal();
    await user.type(within(dialog).getByLabelText('Số tiền (₫)'), '50000');
    await user.type(within(dialog).getByLabelText('Ghi chú'), 'Ăn tối');
    await user.click(within(dialog).getByRole('button', { name: 'Lưu giao dịch' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(postedBody).toEqual({
      type: 'expense',
      walletId: walletA.id,
      categoryId: expenseCategory.id,
      amount: '50000',
      transactionDate: todayLocalDate(),
      note: 'Ăn tối',
    });
    expect(await screen.findByText('Ăn tối')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId(`wallet-balance-${walletA.id}`)).toHaveTextContent('950.000');
    });
  });
});
