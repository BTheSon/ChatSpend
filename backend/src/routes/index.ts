import { Router } from 'express';
import { healthRouter } from './health.routes';
import { walletRouter } from './wallet.routes';
import { categoryRouter } from './category.routes';
import { transactionRouter } from './transaction.routes';
import { statisticsRouter } from './statistics.routes';

/** Router gốc gắn toàn bộ REST API dưới tiền tố /api. */
export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/wallets', walletRouter);
apiRouter.use('/categories', categoryRouter);
apiRouter.use('/transactions', transactionRouter);
apiRouter.use('/statistics', statisticsRouter);
