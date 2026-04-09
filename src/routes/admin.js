const express = require('express');
const router = express.Router();
const {
  getPendingDeposits,
  approveDeposit,
  getPendingWithdrawals,
  approveWithdrawal,
  rejectWithdrawal,
  freezeWallet,
  unfreezeWallet,
  getAllMerchants,
  getStats,
} = require('../controllers/adminController');
const { authenticate, requireRole } = require('../middleware/auth');

router.get('/deposits/pending', authenticate, requireRole('admin'), getPendingDeposits);
router.post('/deposits/:id/approve', authenticate, requireRole('admin'), approveDeposit);
router.get('/withdrawals/pending', authenticate, requireRole('admin'), getPendingWithdrawals);
router.post('/withdrawals/:id/approve', authenticate, requireRole('admin'), approveWithdrawal);
router.post('/withdrawals/:id/reject', authenticate, requireRole('admin'), rejectWithdrawal);
router.post('/wallets/:userId/freeze', authenticate, requireRole('admin'), freezeWallet);
router.post('/wallets/:userId/unfreeze', authenticate, requireRole('admin'), unfreezeWallet);
router.get('/merchants', authenticate, requireRole('admin'), getAllMerchants);
router.get('/stats', authenticate, requireRole('admin'), getStats);

module.exports = router;
