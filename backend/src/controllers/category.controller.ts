import { Request, Response } from 'express';
import { asyncHandler } from '../utils/async-handler';
import * as categoryService from '../services/category.service';
import { CreateCategoryBody, UpdateCategoryBody } from '../validation/category.schema';
import { CategoryType } from '../types/domain';

/** GET /api/categories?type= - danh sách danh mục, lọc tùy chọn theo loại. */
export const listCategories = asyncHandler(async (req: Request, res: Response) => {
  const query = req.validated.query as { type?: CategoryType };
  const categories = await categoryService.listCategories(query.type);
  res.status(200).json({ data: categories });
});

/** POST /api/categories - tạo danh mục Thu/Chi. */
export const createCategory = asyncHandler(async (req: Request, res: Response) => {
  const body = req.validated.body as CreateCategoryBody;
  const category = await categoryService.createCategory(body);
  res.status(201).location(`/api/categories/${category.id}`).json({ data: category });
});

/** GET /api/categories/:categoryId - chi tiết danh mục. */
export const getCategory = asyncHandler(async (req: Request, res: Response) => {
  const { categoryId } = req.validated.params as { categoryId: string };
  const category = await categoryService.getCategory(categoryId);
  res.status(200).json({ data: category });
});

/** PATCH /api/categories/:categoryId - sửa danh mục; Service chặn đổi loại khi đang dùng. */
export const updateCategory = asyncHandler(async (req: Request, res: Response) => {
  const { categoryId } = req.validated.params as { categoryId: string };
  const body = req.validated.body as UpdateCategoryBody;
  const category = await categoryService.updateCategory(categoryId, body);
  res.status(200).json({ data: category });
});

/** DELETE /api/categories/:categoryId - xóa danh mục chưa được sử dụng. */
export const deleteCategory = asyncHandler(async (req: Request, res: Response) => {
  const { categoryId } = req.validated.params as { categoryId: string };
  await categoryService.deleteCategory(categoryId);
  res.status(204).send();
});
