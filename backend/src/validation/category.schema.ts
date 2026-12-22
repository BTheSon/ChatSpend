import { z } from 'zod';
import { requiredTextSchema, uuidSchema } from './common';

export const categoryTypeSchema = z.enum(['income', 'expense'], {
  errorMap: () => ({ message: 'Loại danh mục phải là income hoặc expense' }),
});

const categoryNameSchema = requiredTextSchema(100, 'Tên danh mục');
const categoryIconSchema = requiredTextSchema(50, 'Biểu tượng');
const categoryColorSchema = z
  .string({ required_error: 'Màu sắc là bắt buộc' })
  .regex(/^#[0-9A-Fa-f]{6}$/, 'Màu sắc phải có dạng HEX #RRGGBB');

export const categoryIdParamSchema = z.object({
  categoryId: uuidSchema,
});

export const categoryListQuerySchema = z.object({
  type: categoryTypeSchema.optional(),
});

export const createCategorySchema = z
  .object({
    name: categoryNameSchema,
    type: categoryTypeSchema,
    icon: categoryIconSchema,
    color: categoryColorSchema,
  })
  .strict();

export const updateCategorySchema = z
  .object({
    name: categoryNameSchema.optional(),
    type: categoryTypeSchema.optional(),
    icon: categoryIconSchema.optional(),
    color: categoryColorSchema.optional(),
  })
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Cần ít nhất một trường để cập nhật',
  });

export type CreateCategoryBody = z.infer<typeof createCategorySchema>;
export type UpdateCategoryBody = z.infer<typeof updateCategorySchema>;
