const express = require('express');
const router = express.Router();
const { getBalance, getHistory, fundWallet, withdraw } = require('../controllers/walletController');
const { authenticate } = require('../middleware/auth');
const { validate, fundWalletSchema, withdrawSchema } = require('../utils/validation');

router.get('/balance', authenticate, getBalance);
router.get('/history', authenticate, getHistory);
router.post('/fund', authenticate, validate(fundWalletSchema), fundWallet);
router.post('/withdraw', authenticate, validate(withdrawSchema), withdraw);

module.exports = router;
