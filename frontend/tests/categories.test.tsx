import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CategoriesPage } from '../src/pages/CategoriesPage';
import type { Category } from '../src/types/api';
import {
  apiError,
  apiOk,
  installFetchMock,
  renderWithRouter,
} from './test-utils';

const expenseCategory: Category = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Ăn uống',
  type: 'expense',
  icon: 'utensils',
  color: '#F97316',
  createdAt: '2025-12-20T09:00:00.000Z',
  updatedAt: '2025-12-20T09:00:00.000Z',
};

const incomeCategory: Category = {
  id: '22222222-2222-4222-8222-222222222222',
  name: 'Lương',
  type: 'income',
  icon: 'wallet',
  color: '#22C55E',
  createdAt: '2025-12-21T09:00:00.000Z',
  updatedAt: '2025-12-21T09:00:00.000Z',
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('CategoriesPage (US2)', () => {
  it('hiển thị trạng thái rỗng khi chưa có danh mục', async () => {
    installFetchMock(({ method, path }) => {
      if (method === 'GET' && path === '/categories') return { status: 200, body: { data: [] } };
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    renderWithRouter(<CategoriesPage />);

    expect(
      await screen.findByText(/Chưa có danh mục nào\. Hãy tạo danh mục đầu tiên/),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tạo danh mục đầu tiên' })).toBeInTheDocument();
  });

  it('hiển thị danh sách kèm biểu tượng, badge loại và màu sắc', async () => {
    installFetchMock(({ method, path }) => {
      if (method === 'GET' && path === '/categories') {
        return { status: 200, body: { data: [expenseCategory, incomeCategory] } };
      }
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    renderWithRouter(<CategoriesPage />);

    expect(await screen.findByText('Ăn uống')).toBeInTheDocument();
    expect(screen.getByText('Lương')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Biểu tượng Ăn uống' })).toBeInTheDocument();
    expect(screen.getByText('#F97316')).toBeInTheDocument();
    expect(screen.getByText('#22C55E')).toBeInTheDocument();
    expect(screen.getByTestId(`category-color-${expenseCategory.id}`)).toHaveStyle({
      backgroundColor: 'rgb(249, 115, 22)',
    });
    const items = screen.getAllByRole('listitem');
    expect(within(items[0]).getByText('Chi')).toBeInTheDocument();
    expect(within(items[1]).getByText('Thu')).toBeInTheDocument();
  });

  it('lọc theo loại Thu/Chi bằng query type', async () => {
    const user = userEvent.setup();
    const requestedTypes: Array<string | null> = [];

    installFetchMock(({ method, path, query }) => {
      if (method === 'GET' && path === '/categories') {
        const type = query.get('type');
        requestedTypes.push(type);
        if (type === 'income') return { status: 200, body: { data: [incomeCategory] } };
        if (type === 'expense') return { status: 200, body: { data: [expenseCategory] } };
        return { status: 200, body: { data: [expenseCategory, incomeCategory] } };
      }
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    renderWithRouter(<CategoriesPage />);
    await screen.findByText('Ăn uống');

    await user.selectOptions(screen.getByLabelText('Lọc theo loại'), 'income');

    await waitFor(() => {
      expect(screen.queryByText('Ăn uống')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Lương')).toBeInTheDocument();
    expect(requestedTypes).toEqual([null, 'income']);
  });

  it('validate form danh mục: tên, biểu tượng, màu HEX và không gửi request khi lỗi', async () => {
    const user = userEvent.setup();
    const fetchMock = installFetchMock(({ method, path }) => {
      if (method === 'GET' && path === '/categories') return { status: 200, body: { data: [] } };
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    renderWithRouter(<CategoriesPage />);
    await screen.findByText(/Chưa có danh mục nào/);

    await user.click(screen.getByRole('button', { name: 'Thêm danh mục' }));
    await user.click(screen.getByRole('button', { name: 'Lưu danh mục' }));

    expect(await screen.findByText('Tên danh mục là bắt buộc')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Tên danh mục'), 'Ăn uống');
    const colorInput = screen.getByLabelText('Màu sắc (HEX)');
    await user.clear(colorInput);
    await user.type(colorInput, 'red');
    await user.click(screen.getByRole('button', { name: 'Lưu danh mục' }));

    expect(await screen.findByText('Màu sắc phải có dạng HEX #RRGGBB')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('tạo danh mục mới rồi tải lại danh sách', async () => {
    const user = userEvent.setup();
    let categories: Category[] = [];
    let postedBody: unknown = null;

    installFetchMock(({ method, path, body }) => {
      if (method === 'GET' && path === '/categories') {
        return { status: 200, body: { data: categories } };
      }
      if (method === 'POST' && path === '/categories') {
        postedBody = body;
        const created: Category = {
          ...expenseCategory,
          name: (body as { name: string }).name,
          type: (body as { type: Category['type'] }).type,
          color: (body as { color: string }).color,
        };
        categories = [created];
        return { status: 201, body: { data: created } };
      }
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    renderWithRouter(<CategoriesPage />);
    await screen.findByText(/Chưa có danh mục nào/);

    await user.click(screen.getByRole('button', { name: 'Thêm danh mục' }));
    await user.type(screen.getByLabelText('Tên danh mục'), '  Ăn uống  ');
    await user.selectOptions(screen.getByLabelText('Loại danh mục'), 'expense');
    await user.selectOptions(screen.getByLabelText('Biểu tượng'), 'utensils');
    const colorInput = screen.getByLabelText('Màu sắc (HEX)');
    await user.clear(colorInput);
    await user.type(colorInput, '#F97316');
    await user.click(screen.getByRole('button', { name: 'Lưu danh mục' }));

    await waitFor(() => {
      expect(postedBody).toEqual({
        name: 'Ăn uống',
        type: 'expense',
        icon: 'utensils',
        color: '#F97316',
      });
    });
    expect(await screen.findByText('Ăn uống')).toBeInTheDocument();
  });

  it('hiển thị lỗi 409 từ API khi trùng tên trong cùng loại', async () => {
    const user = userEvent.setup();
    installFetchMock(({ method, path }) => {
      if (method === 'GET' && path === '/categories') {
        return { status: 200, body: { data: [expenseCategory] } };
      }
      if (method === 'POST' && path === '/categories') {
        return apiError(409, 'CONFLICT', 'Tên danh mục đã tồn tại trong cùng loại');
      }
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    renderWithRouter(<CategoriesPage />);
    await screen.findByText('Ăn uống');

    await user.click(screen.getByRole('button', { name: 'Thêm danh mục' }));
    await user.type(screen.getByLabelText('Tên danh mục'), 'ăn uống');
    await user.click(screen.getByRole('button', { name: 'Lưu danh mục' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Tên danh mục đã tồn tại trong cùng loại',
    );
  });

  it('hiển thị lỗi khi tải danh mục thất bại', async () => {
    installFetchMock(({ method, path }) => {
      if (method === 'GET' && path === '/categories') {
        return apiError(500, 'INTERNAL_ERROR', 'Không thể tải danh mục');
      }
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    renderWithRouter(<CategoriesPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Không thể tải danh mục');
  });

  it('sửa và xóa danh mục gọi đúng API', async () => {
    const user = userEvent.setup();
    let categories: Category[] = [expenseCategory];
    const requests: string[] = [];

    installFetchMock(({ method, path, body }) => {
      requests.push(`${method} ${path}`);
      if (method === 'GET' && path === '/categories') {
        return { status: 200, body: { data: categories } };
      }
      if (method === 'PATCH' && path === `/categories/${expenseCategory.id}`) {
        const updated = { ...expenseCategory, ...(body as Partial<Category>) };
        categories = [updated];
        return apiOk(updated);
      }
      if (method === 'DELETE' && path === `/categories/${expenseCategory.id}`) {
        categories = [];
        return { status: 204 };
      }
      throw new Error(`Unexpected request ${method} ${path}`);
    });

    renderWithRouter(<CategoriesPage />);
    await screen.findByText('Ăn uống');

    await user.click(screen.getByRole('button', { name: 'Sửa danh mục Ăn uống' }));
    const nameInput = screen.getByLabelText('Tên danh mục');
    await user.clear(nameInput);
    await user.type(nameInput, 'Ăn uống ngoài');
    await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

    expect(await screen.findByText('Ăn uống ngoài')).toBeInTheDocument();
    expect(requests).toContain(`PATCH /categories/${expenseCategory.id}`);

    await user.click(screen.getByRole('button', { name: 'Xóa danh mục Ăn uống ngoài' }));
    expect(await screen.findByText(/Chưa có danh mục nào/)).toBeInTheDocument();
    expect(requests).toContain(`DELETE /categories/${expenseCategory.id}`);
  });
});
