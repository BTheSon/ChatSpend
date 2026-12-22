import { Router } from 'express';
import { validate } from '../middleware/validate';
import {
  createTransactionSchema,
  transactionIdParamSchema,
  transactionListQuerySchema,
  updateTransactionSchema,
} from '../validation/transaction.schema';
import {
  createTransaction,
  deleteTransaction,
  getTransaction,
  listTransactions,
  updateTransaction,
} from '../controllers/transaction.controller';

export const transactionRouter = Router();

transactionRouter.get(
  '/',
  validate({ query: transactionListQuerySchema }),
  listTransactions,
);
transactionRouter.post('/', validate({ body: createTransactionSchema }), createTransaction);
transactionRouter.get(
  '/:transactionId',
  validate({ params: transactionIdParamSchema }),
  getTransaction,
);
transactionRouter.patch(
  '/:transactionId',
  validate({ params: transactionIdParamSchema, body: updateTransactionSchema }),
  updateTransaction,
);
transactionRouter.delete(
  '/:transactionId',
  validate({ params: transactionIdParamSchema }),
  deleteTransaction,
);
