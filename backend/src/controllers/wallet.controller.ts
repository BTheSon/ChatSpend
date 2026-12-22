import { Request, Response } from 'express';
import { asyncHandler } from '../utils/async-handler';
import * as walletService from '../services/wallet.service';
import { CreateWalletBody, UpdateWalletBody } from '../validation/wallet.schema';

/** GET /api/wallets - danh sách ví kèm số dư hiện tại. */
export const listWallets = asyncHandler(async (_req: Request, res: Response) => {
  const wallets = await walletService.listWallets();
  res.status(200).json({ data: wallets });
});

/** POST /api/wallets - tạo ví mới, trả 201 kèm Location. */
export const createWallet = asyncHandler(async (req: Request, res: Response) => {
  const body = req.validated.body as CreateWalletBody;
  const wallet = await walletService.createWallet(body);
  res.status(201).location(`/api/wallets/${wallet.id}`).json({ data: wallet });
});

/** GET /api/wallets/:walletId - chi tiết ví. */
export const getWallet = asyncHandler(async (req: Request, res: Response) => {
  const { walletId } = req.validated.params as { walletId: string };
  const wallet = await walletService.getWallet(walletId);
  res.status(200).json({ data: wallet });
});

/** PATCH /api/wallets/:walletId - cập nhật một phần thông tin ví. */
export const updateWallet = asyncHandler(async (req: Request, res: Response) => {
  const { walletId } = req.validated.params as { walletId: string };
  const body = req.validated.body as UpdateWalletBody;
  const wallet = await walletService.updateWallet(walletId, body);
  res.status(200).json({ data: wallet });
});

/** DELETE /api/wallets/:walletId - xóa ví chưa có giao dịch. */
export const deleteWallet = asyncHandler(async (req: Request, res: Response) => {
  const { walletId } = req.validated.params as { walletId: string };
  await walletService.deleteWallet(walletId);
  res.status(204).send();
});
