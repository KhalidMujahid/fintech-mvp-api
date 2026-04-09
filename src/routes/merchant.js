const express = require('express');
const router = express.Router();
const {
  createMerchant,
  getMerchant,
  createPaymentLink,
  getPaymentLinks,
  getMerchantTransactions,
  payPaymentLink,
} = require('../controllers/merchantController');
const { authenticate } = require('../middleware/auth');
const { validate, createMerchantSchema, paymentLinkSchema } = require('../utils/validation');

router.post('/register', authenticate, validate(createMerchantSchema), createMerchant);
router.get('/profile', authenticate, getMerchant);
router.post('/payment-link', authenticate, validate(paymentLinkSchema), createPaymentLink);
router.get('/payment-links', authenticate, getPaymentLinks);
router.get('/transactions', authenticate, getMerchantTransactions);
router.post('/pay/:reference', authenticate, payPaymentLink);

module.exports = router;
