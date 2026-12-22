import { z } from 'zod';
import { todayLocalDate } from '../utils/money';

export const uuidSchema = z.string().uuid('ID phải là UUID hợp lệ');

export const nonNegativeMoneySchema = z
  .string({ required_error: 'Giá trị tiền là bắt buộc' })
  .regex(/^\d{1,13}(\.\d{1,2})?$/, 'Số tiền phải là số không âm, tối đa 2 chữ số thập phân');

export const positiveMoneySchema = z
  .string({ required_error: 'Số tiền là bắt buộc' })
  .regex(
    /^(?!0+(\.0{1,2})?$)\d{1,13}(\.\d{1,2})?$/,
    'Số tiền phải lớn hơn 0 và có tối đa 2 chữ số thập phân',
  );

export const signedMoneySchema = z
  .string()
  .regex(/^-?\d{1,13}(\.\d{1,2})?$/, 'Số tiền phải là chuỗi thập phân hợp lệ');

/** Kiểm tra ngày theo lịch thực tế (chặn 2026-02-30, 2026-13-01...). */
export const isoDateSchema = z
  .string({ required_error: 'Ngày là bắt buộc' })
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày phải có định dạng YYYY-MM-DD')
  .refine((value) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return false;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(year, month - 1, day);
    return (
      date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
    );
  }, 'Ngày không hợp lệ');

export const notFutureDateSchema = isoDateSchema.refine(
  (value) => value <= todayLocalDate(),
  'Ngày giao dịch không được sau ngày hiện tại',
);

export const pageQuerySchema = z.coerce
  .number({ invalid_type_error: 'Số trang phải là số nguyên' })
  .int('Số trang phải là số nguyên')
  .min(1, 'Số trang phải lớn hơn hoặc bằng 1')
  .default(1);

export const pageSizeQuerySchema = z.coerce
  .number({ invalid_type_error: 'Kích thước trang phải là số nguyên' })
  .int('Kích thước trang phải là số nguyên')
  .min(1, 'Kích thước trang phải từ 1 đến 100')
  .max(100, 'Kích thước trang phải từ 1 đến 100')
  .default(20);

export const paginationQuerySchema = z.object({
  page: pageQuerySchema,
  pageSize: pageSizeQuerySchema,
});

/** Chuỗi bắt buộc: tự cắt khoảng trắng hai đầu rồi kiểm tra độ dài. */
export function requiredTextSchema(maxLength: number, label: string) {
  return z
    .string({ required_error: `${label} là bắt buộc` })
    .trim()
    .min(1, `${label} là bắt buộc`)
    .max(maxLength, `${label} tối đa ${maxLength} ký tự`);
}
