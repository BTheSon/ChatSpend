import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { apiList, apiOk, installFetchMock, renderApp } from './test-utils';

afterEach(() => {
  vi.unstubAllGlobals();
});

function mockManageApis() {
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

describe('Routing (US2)', () => {
  it('/manage chuyển hướng tới /manage/dashboard với mục Tổng quan active', async () => {
    mockManageApis();
    renderApp({ route: '/manage' });

    expect(
      await screen.findByRole('heading', { name: 'Thống kê tài chính' }),
    ).toBeInTheDocument();
    const sidebar = screen.getByRole('complementary', { name: 'Thanh bên ChatSpend' });
    expect(within(sidebar).getByRole('link', { name: 'Tổng quan' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it.each([
    ['/manage/dashboard', 'Thống kê tài chính', 'Tổng quan'],
    ['/manage/transactions', 'Quản lý giao dịch', 'Giao dịch'],
    ['/manage/accounts', 'Quản lý ví tiền', 'Ví tiền'],
    ['/manage/categories', 'Quản lý danh mục thu chi', 'Danh mục'],
  ])(
    'render trực tiếp %s trong shell với mục active và link Quay lại Chat',
    async (route, heading, activeLabel) => {
      mockManageApis();
      renderApp({ route });

      expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument();
      const sidebar = screen.getByRole('complementary', { name: 'Thanh bên ChatSpend' });
      expect(within(sidebar).getByRole('link', { name: activeLabel })).toHaveAttribute(
        'aria-current',
        'page',
      );
      expect(screen.getByRole('link', { name: /Quay lại Chat/ })).toHaveAttribute('href', '/');
      expect(screen.getByRole('link', { name: /Quay lại Chat/ })).toBeVisible();
    },
  );

  it('link Quay lại Chat đưa về / và không xuất hiện tại /', async () => {
    mockManageApis();
    const user = userEvent.setup();
    renderApp({ route: '/manage/accounts' });

    await screen.findByRole('heading', { name: 'Quản lý ví tiền' });
    await user.click(screen.getByRole('link', { name: /Quay lại Chat/ }));

    expect(await screen.findByRole('heading', { name: 'Trò chuyện' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Nội dung tin nhắn' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Quay lại Chat/ })).not.toBeInTheDocument();
  });

  it.each(['/wallets', '/categories', '/transactions', '/statistics', '/khong-ton-tai'])(
    'đường dẫn không khớp hoặc legacy %s chuyển về /',
    async (route) => {
      mockManageApis();
      renderApp({ route });

      expect(await screen.findByRole('heading', { name: 'Trò chuyện' })).toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: 'Nội dung tin nhắn' })).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: /Quay lại Chat/ })).not.toBeInTheDocument();
    },
  );
});
