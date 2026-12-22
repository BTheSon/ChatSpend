import { NextFunction, Request, Response } from 'express';
import { ZodError, ZodTypeAny } from 'zod';
import { AppError, ErrorDetail } from '../utils/app-error';

export interface ValidationSchemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

// Lưu dữ liệu đã validate vào req.validated thay vì gán lại req.query,
// vì Express 5 định nghĩa req.query là getter chỉ đọc.
declare global {
  namespace Express {
    interface Request {
      validated: {
        body?: unknown;
        query?: unknown;
        params?: unknown;
      };
    }
  }
}

function toDetails(error: ZodError, fallbackField: string): ErrorDetail[] {
  return error.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.join('.') : fallbackField,
    message: issue.message,
  }));
}

/**
 * Middleware validate đầu vào bằng Zod cho body/query/params.
 * Dữ liệu sai bị từ chối ngay tại biên HTTP với 400 VALIDATION_ERROR và
 * danh sách lỗi theo từng trường; Service chỉ nhận dữ liệu đã hợp lệ về kiểu.
 */
export function validate(schemas: ValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      const validated: Request['validated'] = {};

      if (schemas.params) {
        validated.params = schemas.params.parse(req.params);
      }
      if (schemas.query) {
        validated.query = schemas.query.parse(req.query);
      }
      if (schemas.body) {
        validated.body = schemas.body.parse(req.body);
      }

      req.validated = validated;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        let details = toDetails(error, 'body');
        if (schemas.query && !schemas.body) {
          details = toDetails(error, 'query');
        } else if (schemas.params && !schemas.body && !schemas.query) {
          details = toDetails(error, 'params');
        }
        next(new AppError(400, 'VALIDATION_ERROR', 'Dữ liệu không hợp lệ', details));
        return;
      }
      next(error);
    }
  };
}
