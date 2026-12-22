/**
 * Chuẩn hóa số tiền từ PostgreSQL (NUMERIC) về chuỗi thập phân 2 chữ số.
 * API luôn trả tiền dạng chuỗi để tránh mất chính xác khi đi qua JSON number.
 */
export function formatMoney(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') {
    return '0.00';
  }
  const raw = String(value).trim();
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(raw);
  if (!match) {
    return raw;
  }
  const digits = `${match[2]}${match[3] ?? ''}`;
  const isZero = /^0+$/.test(digits);
  const sign = match[1] === '-' && !isZero ? '-' : '';
  const whole = match[2].replace(/^0+(?=\d)/, '');
  const fraction = (match[3] ?? '').padEnd(2, '0').slice(0, 2);
  return `${sign}${whole}.${fraction}`;
}

/** Ngày hiện tại theo lịch địa phương dạng YYYY-MM-DD (dùng cho luật cấm ngày tương lai). */
export function todayLocalDate(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
