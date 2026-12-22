import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WalletsPage } from '../src/pages/WalletsPage';
import type { Wallet } from '../src/types/api';
import { formatCurrency } from '../src/utils/format';
import {
  apiError,
  apiOk,
  installFetchMock,
  renderWithRouter,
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

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('WalletsPage (US1)', () => {
  it('hiển thị trạng thái rỗng và nút tạo ví đầu tiên', async () => {
    installFetchMock(({ method, path }) => {
      if (method === 'GET' && path === '/wallets') return { status: 200, body: { data: [] } };
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    renderWithRouter(<WalletsPage />);

    expect(
      await screen.findByText(/Chưa có ví nào\. Hãy tạo ví đầu tiên/),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tạo ví đầu tiên' })).toBeInTheDocument();
  });

  it('hiển thị danh sách ví cùng số dư ban đầu và số dư hiện tại (kể cả số âm)', async () => {
    installFetchMock(({ method, path }) => {
      if (method === 'GET' && path === '/wallets') {
        return { status: 200, body: { data: [walletA, walletB] } };
      }
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    renderWithRouter(<WalletsPage />);

    expect(await screen.findByText('Ví tiền mặt')).toBeInTheDocument();
    expect(screen.getByText('Ngân hàng')).toBeInTheDocument();
    expect(screen.getByText('Tài khoản ngân hàng')).toBeInTheDocument();
    expect(screen.getByText(formatCurrency('900000.00'))).toBeInTheDocument();
    expect(screen.getByText(formatCurrency('-50000.00'))).toBeInTheDocument();
    // Tổng số dư hiện tại = 900.000 + (-50.000) = 850.000.
    expect(screen.getByText(formatCurrency('850000.00'))).toBeInTheDocument();
  });

  it('validate form: tên bắt buộc và số dư ban đầu không hợp lệ không gửi request', async () => {
    const user = userEvent.setup();
    const fetchMock = installFetchMock(({ method, path }) => {
      if (method === 'GET' && path === '/wallets') return { status: 200, body: { data: [] } };
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    renderWithRouter(<WalletsPage />);
    await screen.findByText(/Chưa có ví nào/);

    await user.click(screen.getByRole('button', { name: 'Thêm ví' }));
    await user.click(screen.getByRole('button', { name: 'Lưu ví' }));

    expect(await screen.findByText('Tên ví là bắt buộc')).toBeInTheDocument();
    expect(
      screen.getByText('Số dư ban đầu phải là số không âm, tối đa 2 chữ số thập phân'),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText('Tên ví'), 'Ví lỗi');
    await user.type(screen.getByLabelText('Số dư ban đầu (₫)'), '-5000');
    await user.click(screen.getByRole('button', { name: 'Lưu ví' }));

    expect(
      await screen.findByText('Số dư ban đầu phải là số không âm, tối đa 2 chữ số thập phân'),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('tạo ví mới, chuẩn hóa số tiền nhập và tải lại danh sách', async () => {
    const user = userEvent.setup();
    let wallets: Wallet[] = [];
    let postedBody: unknown = null;

    installFetchMock(({ method, path, body }) => {
      if (method === 'GET' && path === '/wallets') {
        return { status: 200, body: { data: wallets } };
      }
      if (method === 'POST' && path === '/wallets') {
        postedBody = body;
        const created: Wallet = {
          ...walletA,
          name: (body as { name: string }).name,
          initialBalance: '1000000.00',
          currentBalance: '1000000.00',
        };
        wallets = [created];
        return { status: 201, body: { data: created } };
      }
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    renderWithRouter(<WalletsPage />);
    await screen.findByText(/Chưa có ví nào/);

    await user.click(screen.getByRole('button', { name: 'Thêm ví' }));
    await user.type(screen.getByLabelText('Tên ví'), '  Ví tiền mặt  ');
    await user.selectOptions(screen.getByLabelText('Loại ví'), 'cash');
    await user.type(screen.getByLabelText('Số dư ban đầu (₫)'), '1.000.000');
    await user.click(screen.getByRole('button', { name: 'Lưu ví' }));

    await waitFor(() => {
      expect(postedBody).toEqual({
        name: 'Ví tiền mặt',
        type: 'cash',
        initialBalance: '1000000',
      });
    });
    expect(await screen.findByText('Ví tiền mặt')).toBeInTheDocument();
    expect(screen.getAllByText(formatCurrency('1000000.00')).length).toBeGreaterThan(0);
  });

  it('hiển thị lỗi 409 từ API khi tạo ví trùng tên và giữ form mở', async () => {
    const user = userEvent.setup();
    installFetchMock(({ method, path }) => {
      if (method === 'GET' && path === '/wallets') {
        return { status: 200, body: { data: [walletA] } };
      }
      if (method === 'POST' && path === '/wallets') {
        return apiError(409, 'CONFLICT', 'Tên ví đã tồn tại');
      }
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    renderWithRouter(<WalletsPage />);
    await screen.findByText('Ví tiền mặt');

    await user.click(screen.getByRole('button', { name: 'Thêm ví' }));
    await user.type(screen.getByLabelText('Tên ví'), 'ví tiền mặt');
    await user.type(screen.getByLabelText('Số dư ban đầu (₫)'), '1000');
    await user.click(screen.getByRole('button', { name: 'Lưu ví' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Tên ví đã tồn tại');
    expect(screen.getByRole('heading', { name: 'Thêm ví mới' })).toBeInTheDocument();
  });

  it('hiển thị lỗi khi tải danh sách ví thất bại', async () => {
    installFetchMock(({ method, path }) => {
      if (method === 'GET' && path === '/wallets') {
        return apiError(500, 'INTERNAL_ERROR', 'Đã xảy ra lỗi, vui lòng thử lại sau');
      }
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    renderWithRouter(<WalletsPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Đã xảy ra lỗi, vui lòng thử lại sau',
    );
  });

  it('sửa và xóa ví: gọi API đúng và làm mới danh sách', async () => {
    const user = userEvent.setup();
    let wallets: Wallet[] = [walletA];
    const requests: string[] = [];

    installFetchMock(({ method, path, body }) => {
      requests.push(`${method} ${path}`);
      if (method === 'GET' && path === '/wallets') {
        return { status: 200, body: { data: wallets } };
      }
      if (method === 'PATCH' && path === `/wallets/${walletA.id}`) {
        const updated: Wallet = { ...walletA, ...(body as Partial<Wallet>) };
        wallets = [updated];
        return apiOk(updated);
      }
      if (method === 'DELETE' && path === `/wallets/${walletA.id}`) {
        wallets = [];
        return { status: 204 };
      }
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    renderWithRouter(<WalletsPage />);
    await screen.findByText('Ví tiền mặt');

    await user.click(screen.getByRole('button', { name: 'Sửa ví Ví tiền mặt' }));
    const nameInput = screen.getByLabelText('Tên ví');
    expect(nameInput).toHaveValue('Ví tiền mặt');
    await user.clear(nameInput);
    await user.type(nameInput, 'Ví đổi tên');
    await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

    expect(await screen.findByText('Ví đổi tên')).toBeInTheDocument();
    expect(requests).toContain(`PATCH /wallets/${walletA.id}`);

    await user.click(screen.getByRole('button', { name: 'Xóa ví Ví đổi tên' }));
    expect(await screen.findByText(/Chưa có ví nào/)).toBeInTheDocument();
    expect(requests).toContain(`DELETE /wallets/${walletA.id}`);
  });
});
