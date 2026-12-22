import { Request, Response } from 'express';

/** Trả 404 theo đúng envelope lỗi thống nhất cho mọi đường dẫn không tồn tại. */
export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Không tìm thấy đường dẫn ${req.method} ${req.originalUrl}`,
    },
  });
}
