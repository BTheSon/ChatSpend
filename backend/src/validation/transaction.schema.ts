import { z } from 'zod';
import {
  isoDateSchema,
  notFutureDateSchema,
  pageQuerySchema,
  pageSizeQuerySchema,
  positiveMoneySchema,
  uuidSchema,
} from './common';

export const transactionTypeSchema = z.enum(['income', 'expense'], {
  errorMap: () => ({ message: 'Loại giao dịch phải là income hoặc expense' }),
});

const noteSchema = z
  .string()
  .trim()
  .max(500, 'Ghi chú tối đa 500 ký tự')
  .nullable()
  .optional();

export const transactionIdParamSchema = z.object({
  transactionId: uuidSchema,
});

export const createTransactionSchema = z
  .object({
    walletId: uuidSchema,
    categoryId: uuidSchema,
    type: transactionTypeSchema,
    amount: positiveMoneySchema,
    transactionDate: notFutureDateSchema,
    note: noteSchema,
  })
  .strict();

export const updateTransactionSchema = z
  .object({
    walletId: uuidSchema,
    categoryId: uuidSchema,
    type: transactionTypeSchema,
    amount: positiveMoneySchema,
    transactionDate: notFutureDateSchema,
    note: noteSchema,
  })
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Cần ít nhất một trường để cập nhật',
  });

export const transactionListQuerySchema = z
  .object({
    keyword: z.string().max(200, 'Từ khóa tối đa 200 ký tự').optional(),
    from: isoDateSchema.optional(),
    to: isoDateSchema.optional(),
    categoryId: uuidSchema.optional(),
    walletId: uuidSchema.optional(),
    page: pageQuerySchema,
    pageSize: pageSizeQuerySchema,
  })
  .refine((query) => !query.from || !query.to || query.from <= query.to, {
    message: 'Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc',
    path: ['to'],
  });

export type CreateTransactionBody = z.infer<typeof createTransactionSchema>;
export type UpdateTransactionBody = z.infer<typeof updateTransactionSchema>;
export type TransactionListQuery = z.infer<typeof transactionListQuerySchema>;
