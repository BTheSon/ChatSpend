import { Router } from 'express';
import { validate } from '../middleware/validate';
import { statisticsQuerySchema } from '../validation/statistics.schema';
import { getStatistics } from '../controllers/statistics.controller';

export const statisticsRouter = Router();

statisticsRouter.get('/', validate({ query: statisticsQuerySchema }), getStatistics);
