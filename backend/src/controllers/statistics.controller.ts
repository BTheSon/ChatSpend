import { Request, Response } from 'express';
import { asyncHandler } from '../utils/async-handler';
import * as statisticsService from '../services/statistics.service';
import { StatisticsQuery } from '../validation/statistics.schema';

/** GET /api/statistics - tổng thu/chi/net theo bộ lọc và tổng số dư tất cả ví. */
export const getStatistics = asyncHandler(async (req: Request, res: Response) => {
  const query = req.validated.query as StatisticsQuery;
  const summary = await statisticsService.getStatistics(query);
  res.status(200).json({ data: summary });
});
