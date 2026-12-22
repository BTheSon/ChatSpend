import { Request, Response } from 'express';

/** Health check đơn giản để xác nhận API đang chạy. */
export function getHealth(_req: Request, res: Response): void {
  res.status(200).json({ data: { status: 'ok' } });
}
