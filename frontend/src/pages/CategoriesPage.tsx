import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { getErrorMessage } from '../api/client';
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from '../api/categories';
import { useFinanceRefresh } from '../context/FinanceRefreshContext';
import { CategoryForm } from '../features/categories/CategoryForm';
import { CategoryList } from '../features/categories/CategoryList';
import type { Category, CategoryInput, CategoryType } from '../types/api';

type TypeFilter = 'all' | CategoryType;

/**
 * Trang quản lý danh mục (US2):
 * - Lọc theo loại Thu/Chi (gọi API kèm query type).
 * - Thêm/sửa/xóa danh mục; lỗi 409 khi đổi loại/xóa danh mục đang được dùng
 *   hoặc trùng tên được hiển thị nguyên văn từ backend.
 */
export function CategoriesPage() {
  const { revision } = useFinanceRefresh();
  const [categories, setCategories] = useState<Category[]>([]);
  const [filterType, setFilterType] = useState<TypeFilter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formVisible, setFormVisible] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadCategories = useCallback(async (type: TypeFilter) => {
    try {
      const data = await listCategories(type === 'all' ? undefined : type);
      setCategories(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories(filterType);
  }, [filterType, loadCategories, revision]);

  function openCreateForm() {
    setEditingCategory(null);
    setFormVisible(true);
    setError(null);
  }

  function openEditForm(category: Category) {
    setEditingCategory(category);
    setFormVisible(true);
    setError(null);
  }

  function closeForm() {
    setEditingCategory(null);
    setFormVisible(false);
  }

  async function handleSubmit(values: CategoryInput) {
    setSubmitting(true);
    setError(null);
    try {
      if (editingCategory) {
        await updateCategory(editingCategory.id, values);
      } else {
        await createCategory(values);
      }
      closeForm();
      await loadCategories(filterType);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(category: Category) {
    setError(null);
    try {
      await deleteCategory(category.id);
      if (editingCategory?.id === category.id) {
        closeForm();
      }
      await loadCategories(filterType);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Quản lý danh mục thu chi</h1>
          <p className="page-subtitle">
            Phân loại khoản thu và chi bằng tên, biểu tượng và màu sắc.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreateForm}>
          <Plus size={18} aria-hidden="true" />
          Thêm danh mục
        </button>
      </header>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="toolbar">
        <label htmlFor="category-filter-type">Lọc theo loại</label>
        <select
          id="category-filter-type"
          aria-label="Lọc theo loại"
          value={filterType}
          onChange={(event) => setFilterType(event.target.value as TypeFilter)}
        >
          <option value="all">Tất cả</option>
          <option value="income">Thu</option>
          <option value="expense">Chi</option>
        </select>
      </div>

      {formVisible && (
        <CategoryForm
          initialValue={editingCategory}
          onSubmit={handleSubmit}
          onCancel={closeForm}
          submitting={submitting}
        />
      )}

      {loading ? (
        <p className="state-message">Đang tải danh mục...</p>
      ) : categories.length === 0 && !error ? (
        <div className="empty-state">
          <p>
            {filterType === 'all'
              ? 'Chưa có danh mục nào. Hãy tạo danh mục đầu tiên.'
              : 'Không có danh mục nào thuộc loại này.'}
          </p>
          {filterType === 'all' && (
            <button type="button" className="btn btn-primary" onClick={openCreateForm}>
              Tạo danh mục đầu tiên
            </button>
          )}
        </div>
      ) : categories.length > 0 ? (
        <CategoryList categories={categories} onEdit={openEditForm} onDelete={handleDelete} />
      ) : null}
    </div>
  );
}
