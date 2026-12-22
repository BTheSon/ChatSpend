import { Request, Response } from 'express';
import { asyncHandler } from '../utils/async-handler';
import * as transactionService from '../services/transaction.service';
import {
  CreateTransactionBody,
  TransactionListQuery,
  UpdateTransactionBody,
} from '../validation/transaction.schema';

/** GET /api/transactions - tìm kiếm/lọc/phân trang, trả kèm meta phân trang. */
export const listTransactions = asyncHandler(async (req: Request, res: Response) => {
  const query = req.validated.query as TransactionListQuery;
  const result = await transactionService.listTransactions(query);
  res.status(200).json({ data: result.items, meta: result.meta });
});

/** POST /api/transactions - thêm giao dịch; số dư ví tự cập nhật khi đọc. */
export const createTransaction = asyncHandler(async (req: Request, res: Response) => {
  const body = req.validated.body as CreateTransactionBody;
  const transaction = await transactionService.createTransaction(body);
  res.status(201).location(`/api/transactions/${transaction.id}`).json({ data: transaction });
});

/** GET /api/transactions/:transactionId - chi tiết giao dịch. */
export const getTransaction = asyncHandler(async (req: Request, res: Response) => {
  const { transactionId } = req.validated.params as { transactionId: string };
  const transaction = await transactionService.getTransaction(transactionId);
  res.status(200).json({ data: transaction });
});

/** PATCH /api/transactions/:transactionId - sửa giao dịch. */
export const updateTransaction = asyncHandler(async (req: Request, res: Response) => {
  const { transactionId } = req.validated.params as { transactionId: string };
  const body = req.validated.body as UpdateTransactionBody;
  const transaction = await transactionService.updateTransaction(transactionId, body);
  res.status(200).json({ data: transaction });
});

/** DELETE /api/transactions/:transactionId - xóa giao dịch. */
export const deleteTransaction = asyncHandler(async (req: Request, res: Response) => {
  const { transactionId } = req.validated.params as { transactionId: string };
  await transactionService.deleteTransaction(transactionId);
  res.status(204).send();
});
