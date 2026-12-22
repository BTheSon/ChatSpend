import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/app-error';

interface PostgresLikeError {
  code?: string;
  status?: number;
  type?: string;
}

/**
 * Error handler tập trung:
 * - AppError (lỗi nghiệp vụ có chủ đích) giữ nguyên status/code/message.
 * - Lỗi ràng buộc PostgreSQL được ánh xạ sang 409/400 nếu Service chưa bắt.
 * - Lỗi lạ chỉ log phía server và trả 500 với thông báo an toàn.
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    });
    return;
  }

  const pgError = err as PostgresLikeError | undefined;
  if (pgError && typeof pgError.code === 'string') {
    if (pgError.code === '23505') {
      res.status(409).json({ error: { code: 'CONFLICT', message: 'Dữ liệu đã tồn tại' } });
      return;
    }
    if (pgError.code === '23503') {
      res
        .status(409)
        .json({ error: { code: 'CONFLICT', message: 'Không thể thao tác vì dữ liệu đang được sử dụng' } });
      return;
    }
    if (pgError.code === '23514' || pgError.code === '22P02' || pgError.code === '23502') {
      res
        .status(400)
        .json({ error: { code: 'VALIDATION_ERROR', message: 'Dữ liệu không hợp lệ' } });
      return;
    }
  }

  // Body JSON sai định dạng do express.json() ném ra.
  if (err instanceof SyntaxError && pgError?.status === 400) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Dữ liệu không hợp lệ' } });
    return;
  }

  console.error('Lỗi không mong đợi:', err);
  res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Đã xảy ra lỗi, vui lòng thử lại sau' },
  });
}
