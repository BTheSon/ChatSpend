import { z } from 'zod';
import { isoDateSchema, uuidSchema } from './common';

export const statisticsQuerySchema = z
  .object({
    keyword: z.string().max(200, 'Từ khóa tối đa 200 ký tự').optional(),
    from: isoDateSchema.optional(),
    to: isoDateSchema.optional(),
    categoryId: uuidSchema.optional(),
    walletId: uuidSchema.optional(),
  })
  .refine((query) => !query.from || !query.to || query.from <= query.to, {
    message: 'Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc',
    path: ['to'],
  });

export type StatisticsQuery = z.infer<typeof statisticsQuerySchema>;
