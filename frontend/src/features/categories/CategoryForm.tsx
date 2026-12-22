import { FormEvent, useEffect, useState } from 'react';
import type { Category, CategoryInput, CategoryType } from '../../types/api';
import { CATEGORY_ICON_OPTIONS } from '../../utils/format';
import { categoryFormSchema, zodFieldErrors } from '../../validation/schemas';

interface CategoryFormProps {
  initialValue: Category | null;
  onSubmit: (values: CategoryInput) => Promise<void> | void;
  onCancel: () => void;
  submitting?: boolean;
}

/**
 * Form thêm/sửa danh mục Thu/Chi. Validate tên, loại, biểu tượng và mã màu HEX
 * theo đúng hợp đồng OpenAPI trước khi gửi API.
 */
export function CategoryForm({
  initialValue,
  onSubmit,
  onCancel,
  submitting = false,
}: CategoryFormProps) {
  const [name, setName] = useState(initialValue?.name ?? '');
  const [type, setType] = useState<CategoryType>(initialValue?.type ?? 'expense');
  const [icon, setIcon] = useState(initialValue?.icon ?? 'utensils');
  const [color, setColor] = useState(initialValue?.color ?? '#F97316');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    setName(initialValue?.name ?? '');
    setType(initialValue?.type ?? 'expense');
    setIcon(initialValue?.icon ?? 'utensils');
    setColor(initialValue?.color ?? '#F97316');
    setErrors({});
  }, [initialValue]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = categoryFormSchema.safeParse({ name, type, icon, color });
    if (!result.success) {
      setErrors(zodFieldErrors(result.error));
      return;
    }
    setErrors({});
    await onSubmit(result.data);
  }

  const validColor = /^#[0-9A-Fa-f]{6}$/.test(color.trim());

  return (
    <form className="card form-card" onSubmit={handleSubmit} noValidate>
      <h2>{initialValue ? 'Sửa danh mục' : 'Thêm danh mục mới'}</h2>

      <div className="form-grid">
        <div className="field">
          <label htmlFor="category-name">Tên danh mục</label>
          <input
            id="category-name"
            type="text"
            value={name}
            maxLength={100}
            placeholder="Ví dụ: Ăn uống"
            onChange={(event) => setName(event.target.value)}
          />
          {errors.name && <span className="field-error">{errors.name}</span>}
        </div>

        <div className="field">
          <label htmlFor="category-type">Loại danh mục</label>
          <select
            id="category-type"
            value={type}
            onChange={(event) => setType(event.target.value as CategoryType)}
          >
            <option value="expense">Chi</option>
            <option value="income">Thu</option>
          </select>
          {errors.type && <span className="field-error">{errors.type}</span>}
        </div>

        <div className="field">
          <label htmlFor="category-icon">Biểu tượng</label>
          <select
            id="category-icon"
            value={icon}
            onChange={(event) => setIcon(event.target.value)}
          >
            {CATEGORY_ICON_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          {errors.icon && <span className="field-error">{errors.icon}</span>}
        </div>

        <div className="field">
          <label htmlFor="category-color">Màu sắc (HEX)</label>
          <div className="color-input-row">
            <span
              className="color-preview"
              style={{ backgroundColor: validColor ? color.trim() : 'transparent' }}
              aria-hidden="true"
            />
            <input
              id="category-color"
              type="text"
              value={color}
              placeholder="#F97316"
              onChange={(event) => setColor(event.target.value)}
            />
          </div>
          {errors.color && <span className="field-error">{errors.color}</span>}
        </div>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Đang lưu...' : initialValue ? 'Lưu thay đổi' : 'Lưu danh mục'}
        </button>
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Hủy
        </button>
      </div>
    </form>
  );
}
