import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { apiList, apiOk, installFetchMock, renderApp } from './test-utils';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function mockReferenceApis() {
  return installFetchMock(({ method, path }) => {
    if (method === 'GET' && path === '/wallets') return apiList([]);
    if (method === 'GET' && path === '/categories') return apiList([]);
    if (method === 'GET' && path === '/transactions') {
      return apiList([], { page: 1, pageSize: 20, total: 0 });
    }
    if (method === 'GET' && path === '/statistics') {
      return apiOk({
        totalIncome: '0.00',
        totalExpense: '0.00',
        net: '0.00',
        totalWalletBalance: '0.00',
        transactionCount: 0,
      });
    }
    return apiOk({});
  });
}

function getSidebar() {
  return screen.getByRole('complementary', { name: 'Thanh bên ChatSpend' });
}

describe('AppSidebar (US2)', () => {
  it('thu gọn/mở rộng trên chat và trang quản lý, giữ trạng thái khi điều hướng', async () => {
    mockReferenceApis();
    const user = userEvent.setup();
    renderApp({ route: '/' });
    const sidebar = getSidebar();

    expect(within(sidebar).getByRole('button', { name: 'Thu gọn sidebar' })).toBeInTheDocument();
    await user.click(within(sidebar).getByRole('button', { name: 'Thu gọn sidebar' }));
    expect(sidebar).toHaveClass('sidebar-collapsed');
    expect(within(sidebar).getByRole('button', { name: 'Mở rộng sidebar' })).toBeInTheDocument();
    // Các chức năng vẫn truy cập được khi đã thu gọn.
    expect(within(sidebar).getByRole('button', { name: /Phiên mới/ })).toBeInTheDocument();
    expect(within(sidebar).getByRole('button', { name: /Nhập thủ công/ })).toBeInTheDocument();
    expect(within(sidebar).getByRole('link', { name: 'Ví tiền' })).toBeInTheDocument();

    await user.click(within(sidebar).getByRole('link', { name: 'Ví tiền' }));
    await screen.findByRole('heading', { name: 'Quản lý ví tiền' });
    expect(getSidebar()).toHaveClass('sidebar-collapsed');
    expect(
      within(getSidebar()).getByRole('button', { name: 'Mở rộng sidebar' }),
    ).toBeInTheDocument();

    await user.click(within(getSidebar()).getByRole('button', { name: 'Mở rộng sidebar' }));
    expect(getSidebar()).not.toHaveClass('sidebar-collapsed');
    expect(
      within(getSidebar()).getByRole('button', { name: 'Thu gọn sidebar' }),
    ).toBeInTheDocument();
  });

  it('hiển thị placeholder lịch sử phiên và bốn mục Quản lý thủ công đúng đường dẫn', () => {
    mockReferenceApis();
    renderApp({ route: '/' });
    const sidebar = getSidebar();

    expect(within(sidebar).getByText(/Chưa có phiên trò chuyện nào/)).toBeInTheDocument();
    expect(within(sidebar).getByText(/Lịch sử phiên sẽ được bổ sung/)).toBeInTheDocument();

    const manageNav = within(sidebar).getByRole('navigation', { name: 'Quản lý thủ công' });
    const links = [
      ['Tổng quan', '/manage/dashboard'],
      ['Giao dịch', '/manage/transactions'],
      ['Ví tiền', '/manage/accounts'],
      ['Danh mục', '/manage/categories'],
    ] as const;
    for (const [label, href] of links) {
      const link = within(manageNav).getByRole('link', { name: label });
      expect(link).toHaveAttribute('href', href);
    }
  });

  it('nút Phiên mới xóa hội thoại ngay, không hỏi xác nhận và không gọi API ghi', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const fetchMock = installFetchMock(() => {
      throw new Error('Không được gọi API từ thao tác chat/phiên mới');
    });
    const user = userEvent.setup();
    renderApp({ route: '/' });

    const textbox = screen.getByRole('textbox', { name: 'Nội dung tin nhắn' });
    await user.type(textbox, 'nội dung cũ');
    await user.click(screen.getByRole('button', { name: 'Gửi' }));
    expect(screen.getByText('nội dung cũ')).toBeInTheDocument();

    await user.click(within(getSidebar()).getByRole('button', { name: /Phiên mới/ }));

    expect(confirmSpy).not.toHaveBeenCalled();
    expect(screen.getByText(/Xin chào/)).toBeInTheDocument();
    expect(screen.queryByText('nội dung cũ')).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('giữ hội thoại khi điều hướng và nút Phiên mới ở trang quản lý đưa về chat, xóa hội thoại', async () => {
    const requests: Array<{ method: string; path: string }> = [];
    installFetchMock(({ method, path }) => {
      requests.push({ method, path });
      if (method === 'GET' && path === '/wallets') return apiList([]);
      if (method === 'GET' && path === '/categories') return apiList([]);
      if (method === 'GET' && path === '/statistics') {
        return apiOk({
          totalIncome: '0.00',
          totalExpense: '0.00',
          net: '0.00',
          totalWalletBalance: '0.00',
          transactionCount: 0,
        });
      }
      return apiOk({});
    });

    const user = userEvent.setup();
    renderApp({ route: '/' });
    const textbox = screen.getByRole('textbox', { name: 'Nội dung tin nhắn' });
    await user.type(textbox, 'ghi nhớ hội thoại');
    await user.click(screen.getByRole('button', { name: 'Gửi' }));

    await user.click(within(getSidebar()).getByRole('link', { name: 'Tổng quan' }));
    await screen.findByRole('heading', { name: 'Thống kê tài chính' });
    expect(screen.getByRole('link', { name: /Quay lại Chat/ })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: /Quay lại Chat/ }));
    await screen.findByRole('heading', { name: 'Trò chuyện' });
    expect(screen.getByText('ghi nhớ hội thoại')).toBeInTheDocument();

    requests.length = 0;
    await user.click(within(getSidebar()).getByRole('link', { name: 'Tổng quan' }));
    await screen.findByRole('heading', { name: 'Thống kê tài chính' });
    await user.click(within(getSidebar()).getByRole('button', { name: /Phiên mới/ }));

    await screen.findByRole('heading', { name: 'Trò chuyện' });
    expect(screen.getByText(/Xin chào/)).toBeInTheDocument();
    expect(screen.queryByText('ghi nhớ hội thoại')).not.toBeInTheDocument();
    await waitFor(() => {
      expect(requests.every((request) => request.method === 'GET')).toBe(true);
    });
  });
});
