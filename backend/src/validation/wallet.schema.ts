import { z } from 'zod';
import { nonNegativeMoneySchema, requiredTextSchema, uuidSchema } from './common';

export const walletTypeSchema = z.enum(['cash', 'bank', 'e_wallet', 'other'], {
  errorMap: () => ({ message: 'Loại ví phải là cash, bank, e_wallet hoặc other' }),
});

const walletNameSchema = requiredTextSchema(100, 'Tên ví');

export const walletIdParamSchema = z.object({
  walletId: uuidSchema,
});

export const createWalletSchema = z
  .object({
    name: walletNameSchema,
    type: walletTypeSchema,
    initialBalance: nonNegativeMoneySchema,
  })
  .strict();

export const updateWalletSchema = z
  .object({
    name: walletNameSchema.optional(),
    type: walletTypeSchema.optional(),
    initialBalance: nonNegativeMoneySchema.optional(),
  })
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Cần ít nhất một trường để cập nhật',
  });

export type CreateWalletBody = z.infer<typeof createWalletSchema>;
export type UpdateWalletBody = z.infer<typeof updateWalletSchema>;
