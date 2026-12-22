import { query } from '../db/pool';
import { AppError } from '../utils/app-error';
import { isForeignKeyViolation, isUniqueViolation } from '../utils/pg-error';
import {
  Category,
  CategoryCreateInput,
  CategoryType,
  CategoryUpdateInput,
} from '../types/domain';

interface CategoryRow {
  id: string;
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
  created_at: Date | string;
  updated_at: Date | string;
}

const CATEGORY_COLUMNS = `
  id, name, type, icon, color::text AS color, created_at, updated_at
`;

function mapCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    icon: row.icon,
    color: row.color.trim(),
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

/** Danh sách danh mục, có thể lọc theo loại Thu/Chi từ query string. */
export async function listCategories(type?: CategoryType): Promise<Category[]> {
  if (type) {
    const result = await query<CategoryRow>(
      `SELECT ${CATEGORY_COLUMNS} FROM categories WHERE type = $1 ORDER BY lower(name) ASC`,
      [type],
    );
    return result.rows.map(mapCategory);
  }
  const result = await query<CategoryRow>(
    `SELECT ${CATEGORY_COLUMNS} FROM categories ORDER BY type ASC, lower(name) ASC`,
  );
  return result.rows.map(mapCategory);
}

export async function getCategory(id: string): Promise<Category> {
  const result = await query<CategoryRow>(`SELECT ${CATEGORY_COLUMNS} FROM categories WHERE id = $1::uuid`, [
    id,
  ]);
  if (result.rowCount === 0) {
    throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy danh mục');
  }
  return mapCategory(result.rows[0]);
}

/**
 * Tạo danh mục. Trùng tên trong cùng loại bị unique index
 * (type, lower(name)) chặn và được ánh xạ thành 409.
 */
export async function createCategory(input: CategoryCreateInput): Promise<Category> {
  try {
    const result = await query<CategoryRow>(
      `INSERT INTO categories (name, type, icon, color, created_at, updated_at)
       VALUES ($1, $2, $3, $4, now(), now())
       RETURNING ${CATEGORY_COLUMNS}`,
      [input.name.trim(), input.type, input.icon.trim(), input.color],
    );
    return mapCategory(result.rows[0]);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError(409, 'CONFLICT', 'Tên danh mục đã tồn tại trong cùng loại');
    }
    throw error;
  }
}

/**
 * Cập nhật danh mục. Nếu đổi loại mà danh mục đang được giao dịch sử dụng,
 * từ chối bằng 409 để không làm sai lệch phân loại giao dịch.
 */
export async function updateCategory(id: string, input: CategoryUpdateInput): Promise<Category> {
  const existing = await query<{ id: string; type: CategoryType }>(
    'SELECT id, type FROM categories WHERE id = $1::uuid',
    [id],
  );
  if (existing.rowCount === 0) {
    throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy danh mục');
  }

  if (input.type !== undefined && input.type !== existing.rows[0].type) {
    const used = await query<{ exists: boolean }>(
      'SELECT EXISTS (SELECT 1 FROM transactions WHERE category_id = $1::uuid) AS exists',
      [id],
    );
    if (used.rows[0]?.exists) {
      throw new AppError(
        409,
        'CONFLICT',
        'Không thể đổi loại danh mục đang được giao dịch sử dụng',
      );
    }
  }

  const assignments: string[] = [];
  const params: unknown[] = [];

  if (input.name !== undefined) {
    params.push(input.name.trim());
    assignments.push(`name = $${params.length}`);
  }
  if (input.type !== undefined) {
    params.push(input.type);
    assignments.push(`type = $${params.length}`);
  }
  if (input.icon !== undefined) {
    params.push(input.icon.trim());
    assignments.push(`icon = $${params.length}`);
  }
  if (input.color !== undefined) {
    params.push(input.color);
    assignments.push(`color = $${params.length}`);
  }

  if (assignments.length === 0) {
    return getCategory(id);
  }

  params.push(id);
  assignments.push('updated_at = now()');

  try {
    const result = await query<CategoryRow>(
      `UPDATE categories SET ${assignments.join(', ')} WHERE id = $${params.length}::uuid RETURNING ${CATEGORY_COLUMNS}`,
      params,
    );
    if (result.rowCount === 0) {
      throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy danh mục');
    }
    return mapCategory(result.rows[0]);
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (isUniqueViolation(error)) {
      throw new AppError(409, 'CONFLICT', 'Tên danh mục đã tồn tại trong cùng loại');
    }
    throw error;
  }
}

/** Xóa danh mục: chặn khi còn giao dịch sử dụng, khóa ngoại RESTRICT bảo vệ cuối cùng. */
export async function deleteCategory(id: string): Promise<void> {
  const existing = await query<{ id: string }>('SELECT id FROM categories WHERE id = $1::uuid', [id]);
  if (existing.rowCount === 0) {
    throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy danh mục');
  }

  const used = await query<{ exists: boolean }>(
    'SELECT EXISTS (SELECT 1 FROM transactions WHERE category_id = $1::uuid) AS exists',
    [id],
  );
  if (used.rows[0]?.exists) {
    throw new AppError(409, 'CONFLICT', 'Không thể xóa danh mục đang được giao dịch sử dụng');
  }

  try {
    await query('DELETE FROM categories WHERE id = $1::uuid', [id]);
  } catch (error) {
    if (isForeignKeyViolation(error)) {
      throw new AppError(409, 'CONFLICT', 'Không thể xóa danh mục đang được giao dịch sử dụng');
    }
    throw error;
  }
}
