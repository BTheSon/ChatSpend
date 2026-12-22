import { z } from 'zod';
import { normalizeMoneyInput, todayLocalDate } from '../utils/format';

const walletTypeSchema = z.enum(['cash', 'bank', 'e_wallet', 'other'], {
  errorMap: () => ({ message: 'Loại ví không hợp lệ' }),
});

const categoryTypeSchema = z.enum(['income', 'expense'], {
  errorMap: () => ({ message: 'Loại danh mục không hợp lệ' }),
});

const nonNegativeMoneySchema = z
  .string()
  .transform(normalizeMoneyInput)
  .refine(
    (value) => /^\d{1,13}(\.\d{1,2})?$/.test(value),
    'Số dư ban đầu phải là số không âm, tối đa 2 chữ số thập phân',
  );

const positiveMoneySchema = z
  .string()
  .transform(normalizeMoneyInput)
  .refine(
    (value) => /^(?!0+(\.0{1,2})?$)\d{1,13}(\.\d{1,2})?$/.test(value),
    'Số tiền phải lớn hơn 0, tối đa 2 chữ số thập phân',
  );

export const walletFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Tên ví là bắt buộc')
    .max(100, 'Tên ví tối đa 100 ký tự'),
  type: walletTypeSchema,
  initialBalance: nonNegativeMoneySchema,
});

export const categoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Tên danh mục là bắt buộc')
    .max(100, 'Tên danh mục tối đa 100 ký tự'),
  type: categoryTypeSchema,
  icon: z
    .string()
    .trim()
    .min(1, 'Biểu tượng là bắt buộc')
    .max(50, 'Biểu tượng tối đa 50 ký tự'),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Màu sắc phải có dạng HEX #RRGGBB'),
});

export const transactionFormSchema = z.object({
  type: categoryTypeSchema,
  walletId: z.string().trim().min(1, 'Vui lòng chọn ví'),
  categoryId: z.string().trim().min(1, 'Vui lòng chọn danh mục'),
  amount: positiveMoneySchema,
  transactionDate: z
    .string()
    .min(1, 'Ngày giao dịch là bắt buộc')
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày giao dịch không hợp lệ')
    .refine((value) => {
      const [year, month, day] = value.split('-').map(Number);
      const date = new Date(year, month - 1, day);
      return (
        date.getFullYear() === year &&
        date.getMonth() === month - 1 &&
        date.getDate() === day
      );
    }, 'Ngày giao dịch không hợp lệ')
    .refine((value) => value <= todayLocalDate(), 'Ngày giao dịch không được sau ngày hiện tại'),
  note: z.string().trim().max(500, 'Ghi chú tối đa 500 ký tự'),
});

export type WalletFormValues = z.infer<typeof walletFormSchema>;
export type CategoryFormValues = z.infer<typeof categoryFormSchema>;
export type TransactionFormValues = z.infer<typeof transactionFormSchema>;

/** Đổi ZodError thành map { tênTrường: thôngBáoĐầuTiên } để hiển thị dưới ô nhập. */
export function zodFieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = issue.path.join('.') || 'form';
    if (!result[field]) {
      result[field] = issue.message;
    }
  }
  return result;
}
