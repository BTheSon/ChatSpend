import { Router } from 'express';
import { validate } from '../middleware/validate';
import {
  categoryIdParamSchema,
  categoryListQuerySchema,
  createCategorySchema,
  updateCategorySchema,
} from '../validation/category.schema';
import {
  createCategory,
  deleteCategory,
  getCategory,
  listCategories,
  updateCategory,
} from '../controllers/category.controller';

export const categoryRouter = Router();

categoryRouter.get(
  '/',
  validate({ query: categoryListQuerySchema }),
  listCategories,
);
categoryRouter.post('/', validate({ body: createCategorySchema }), createCategory);
categoryRouter.get('/:categoryId', validate({ params: categoryIdParamSchema }), getCategory);
categoryRouter.patch(
  '/:categoryId',
  validate({ params: categoryIdParamSchema, body: updateCategorySchema }),
  updateCategory,
);
categoryRouter.delete('/:categoryId', validate({ params: categoryIdParamSchema }), deleteCategory);
