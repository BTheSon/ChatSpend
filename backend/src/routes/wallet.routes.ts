import { Router } from 'express';
import { validate } from '../middleware/validate';
import {
  createWalletSchema,
  updateWalletSchema,
  walletIdParamSchema,
} from '../validation/wallet.schema';
import {
  createWallet,
  deleteWallet,
  getWallet,
  listWallets,
  updateWallet,
} from '../controllers/wallet.controller';

export const walletRouter = Router();

walletRouter.get('/', listWallets);
walletRouter.post('/', validate({ body: createWalletSchema }), createWallet);
walletRouter.get('/:walletId', validate({ params: walletIdParamSchema }), getWallet);
walletRouter.patch(
  '/:walletId',
  validate({ params: walletIdParamSchema, body: updateWalletSchema }),
  updateWallet,
);
walletRouter.delete('/:walletId', validate({ params: walletIdParamSchema }), deleteWallet);
