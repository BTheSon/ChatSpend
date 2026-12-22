import { describe, expect, it } from 'vitest';
import {
  categoryListQuerySchema,
  createCategorySchema,
  updateCategorySchema,
} from '../../src/validation/category.schema';

const validCategory = {
  name: 'Ăn uống',
  type: 'expense',
  icon: 'utensils',
  color: '#F97316',
};

describe('Category Zod schemas', () => {
  it('chấp nhận danh mục hợp lệ và trim tên/icon', () => {
    expect(
      createCategorySchema.parse({
        ...validCategory,
        name: '  Ăn uống ',
        icon: ' utensils ',
      }),
    ).toEqual(validCategory);
  });

  it('từ chối loại danh mục sai, màu sai định dạng, icon rỗng hoặc quá dài', () => {
    expect(() => createCategorySchema.parse({ ...validCategory, type: 'other' })).toThrow();
    for (const color of ['F97316', '#F97', '#GGGGGG', '#F973160', '']) {
      expect(() => createCategorySchema.parse({ ...validCategory, color })).toThrow();
    }
    expect(() => createCategorySchema.parse({ ...validCategory, icon: '   ' })).toThrow();
    expect(() =>
      createCategorySchema.parse({ ...validCategory, icon: 'a'.repeat(51) }),
    ).toThrow();
    expect(() =>
      createCategorySchema.parse({ ...validCategory, name: 'a'.repeat(101) }),
    ).toThrow();
  });

  it('chấp nhận mã màu hex chữ hoa và chữ thường', () => {
    expect(createCategorySchema.parse({ ...validCategory, color: '#f97316' }).color).toBe(
      '#f97316',
    );
    expect(createCategorySchema.parse({ ...validCategory, color: '#22C55E' }).color).toBe(
      '#22C55E',
    );
  });

  it('update yêu cầu ít nhất một trường và chặn trường lạ', () => {
    expect(() => updateCategorySchema.parse({})).toThrow();
    expect(updateCategorySchema.parse({ color: '#000000' })).toEqual({ color: '#000000' });
    expect(() =>
      updateCategorySchema.parse({ ...validCategory, extra: true }),
    ).toThrow();
  });

  it('query lọc theo loại hợp lệ', () => {
    expect(categoryListQuerySchema.parse({})).toEqual({});
    expect(categoryListQuerySchema.parse({ type: 'income' })).toEqual({ type: 'income' });
    expect(() => categoryListQuerySchema.parse({ type: 'expense ' })).toThrow();
  });
});
