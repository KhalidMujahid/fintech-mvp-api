const { Merchant, PaymentLink } = require('../models/Merchant');
const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const db = require('../config/db');
const { generateReference } = require('../utils/auth');

async function createMerchant(req, res, next) {
  try {
    const { businessName } = req.body;
    
    const existingMerchant = await Merchant.findByOwner(req.user.id);
    if (existingMerchant) {
      return res.status(400).json({ success: false, message: 'Merchant account already exists' });
    }

    const wallet = await Wallet.findByUserId(req.user.id);
    if (!wallet) {
      return res.status(404).json({ success: false, message: 'Wallet not found' });
    }

    const merchant = await Merchant.create({
      businessName,
      ownerId: req.user.id,
      walletId: wallet.id,
    });

    res.status(201).json({
      success: true,
      message: 'Merchant account created',
      data: merchant,
    });
  } catch (error) {
    next(error);
  }
}

async function getMerchant(req, res, next) {
  try {
    const merchant = await Merchant.findByOwner(req.user.id);
    
    if (!merchant) {
      return res.status(404).json({ success: false, message: 'Merchant account not found' });
    }

    const wallet = await Wallet.findById(merchant.wallet_id);

    res.json({
      success: true,
      data: {
        ...merchant,
        wallet: wallet ? {
          id: wallet.id,
          balance: wallet.balance,
          currency: wallet.currency,
        } : null,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function createPaymentLink(req, res, next) {
  try {
    const { amount, description } = req.body;
    
    const merchant = await Merchant.findByOwner(req.user.id);
    if (!merchant) {
      return res.status(404).json({ success: false, message: 'Merchant account not found' });
    }

    if (merchant.status !== 'active') {
      return res.status(400).json({ success: false, message: 'Merchant account is not active' });
    }

    const reference = generateReference();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    const paymentLink = await PaymentLink.create({
      merchantId: merchant.id,
      amount,
      description,
      reference,
      expiresAt,
    });

    res.status(201).json({
      success: true,
      data: {
        id: paymentLink.id,
        reference: paymentLink.reference,
        amount: paymentLink.amount,
        description: paymentLink.description,
        status: paymentLink.status,
        expiresAt: paymentLink.expires_at,
        paymentUrl: `/pay/${paymentLink.reference}`,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function getPaymentLinks(req, res, next) {
  try {
    const merchant = await Merchant.findByOwner(req.user.id);
    if (!merchant) {
      return res.status(404).json({ success: false, message: 'Merchant account not found' });
    }

    const paymentLinks = await PaymentLink.findByMerchant(merchant.id);

    res.json({
      success: true,
      data: paymentLinks,
    });
  } catch (error) {
    next(error);
  }
}

async function getMerchantTransactions(req, res, next) {
  try {
    const merchant = await Merchant.findByOwner(req.user.id);
    if (!merchant) {
      return res.status(404).json({ success: false, message: 'Merchant account not found' });
    }

    const transactions = await Transaction.findByWallet(merchant.wallet_id);

    res.json({
      success: true,
      data: transactions,
    });
  } catch (error) {
    next(error);
  }
}

async function payPaymentLink(req, res, next) {
  try {
    const { reference } = req.params;
    
    const paymentLink = await PaymentLink.findByReference(reference);
    if (!paymentLink) {
      return res.status(404).json({ success: false, message: 'Payment link not found' });
    }

    if (paymentLink.status !== 'active') {
      return res.status(400).json({ success: false, message: 'Payment link is not active' });
    }

    if (new Date(paymentLink.expires_at) < new Date()) {
      return res.status(400).json({ success: false, message: 'Payment link has expired' });
    }

    const senderWallet = await Wallet.findByUserId(req.user.id);
    if (!senderWallet) {
      return res.status(404).json({ success: false, message: 'Sender wallet not found' });
    }

    if (parseFloat(senderWallet.balance) < paymentLink.amount) {
      return res.status(400).json({ success: false, message: 'Insufficient balance' });
    }

    const merchant = await Merchant.findById(paymentLink.merchant_id);
    if (!merchant) {
      return res.status(404).json({ success: false, message: 'Merchant not found' });
    }

    const merchantWallet = await Wallet.findById(merchant.wallet_id);
    if (!merchantWallet) {
      return res.status(404).json({ success: false, message: 'Merchant wallet not found' });
    }

    const txnReference = generateReference();
    const client = await db.getClient();
    
    try {
      await client.query('BEGIN');
      
      const debitResult = await Wallet.debit(senderWallet.id, paymentLink.amount, client);
      if (!debitResult) {
        throw new Error('Insufficient balance');
      }

      await Wallet.credit(merchantWallet.id, paymentLink.amount, client);

      await Transaction.create({
        senderWalletId: senderWallet.id,
        receiverWalletId: merchantWallet.id,
        amount: paymentLink.amount,
        type: 'merchant_payment',
        reference: txnReference,
        narration: paymentLink.description || 'Payment',
        client,
      });

      await PaymentLink.updateStatus(paymentLink.id, 'paid');
      
      await client.query('COMMIT');

      res.json({
        success: true,
        message: 'Payment successful',
        data: {
          transaction: {
            reference: txnReference,
            amount: paymentLink.amount,
            type: 'merchant_payment',
            status: 'completed',
            description: paymentLink.description,
          },
        },
      });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createMerchant,
  getMerchant,
  createPaymentLink,
  getPaymentLinks,
  getMerchantTransactions,
  payPaymentLink,
};
