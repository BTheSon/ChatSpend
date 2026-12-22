interface PgErrorShape {
  code?: string;
  constraint?: string;
}

/** Đọc mã lỗi PostgreSQL từ một giá trị bất kỳ bị throw. */
export function getPgError(error: unknown): PgErrorShape | null {
  if (error && typeof error === 'object') {
    const candidate = error as PgErrorShape;
    if (typeof candidate.code === 'string') {
      return candidate;
    }
  }
  return null;
}

export function isUniqueViolation(error: unknown, constraint?: string): boolean {
  const pgError = getPgError(error);
  if (!pgError || pgError.code !== '23505') return false;
  return constraint ? pgError.constraint === constraint : true;
}

export function isForeignKeyViolation(error: unknown): boolean {
  return getPgError(error)?.code === '23503';
}
