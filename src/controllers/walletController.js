const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const db = require('../config/db');
const { generateReference } = require('../utils/auth');

async function getBalance(req, res, next) {
  try {
    const wallet = await Wallet.findByUserId(req.user.id);
    
    if (!wallet) {
      return res.status(404).json({ success: false, message: 'Wallet not found' });
    }

    res.json({
      success: true,
      data: {
        id: wallet.id,
        balance: wallet.balance,
        currency: wallet.currency,
        status: wallet.status,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function getHistory(req, res, next) {
  try {
    const wallet = await Wallet.findByUserId(req.user.id);
    
    if (!wallet) {
      return res.status(404).json({ success: false, message: 'Wallet not found' });
    }

    const { type, status, startDate, endDate, limit = 50, offset = 0 } = req.query;
    
    const transactions = await Transaction.getTransactionHistory(wallet.id, {
      type,
      status,
      startDate,
      endDate,
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({
      success: true,
      data: transactions,
    });
  } catch (error) {
    next(error);
  }
}

async function fundWallet(req, res, next) {
  try {
    const { amount } = req.body;
    const wallet = await Wallet.findByUserId(req.user.id);
    
    if (!wallet) {
      return res.status(404).json({ success: false, message: 'Wallet not found' });
    }

    const reference = generateReference();
    const client = await db.getClient();
    
    try {
      await client.query('BEGIN');
      
      await Transaction.create({
        senderWalletId: null,
        receiverWalletId: wallet.id,
        amount,
        type: 'deposit',
        reference,
        narration: 'Wallet funding',
        client,
      });

      await Wallet.credit(wallet.id, amount, client);
      
      await client.query('COMMIT');

      const updatedWallet = await Wallet.findById(wallet.id);

      res.json({
        success: true,
        message: 'Wallet funded successfully',
        data: {
          transaction: {
            reference,
            amount,
            type: 'deposit',
            status: 'completed',
          },
          wallet: {
            id: updatedWallet.id,
            balance: updatedWallet.balance,
            currency: updatedWallet.currency,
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

async function withdraw(req, res, next) {
  try {
    const { bankName, accountNumber, accountName, amount } = req.body;
    const wallet = await Wallet.findByUserId(req.user.id);
    
    if (!wallet) {
      return res.status(404).json({ success: false, message: 'Wallet not found' });
    }

    if (parseFloat(wallet.balance) < amount) {
      return res.status(400).json({ success: false, message: 'Insufficient balance' });
    }

    const reference = generateReference();
    const client = await db.getClient();
    
    try {
      await client.query('BEGIN');
      
      const debitResult = await Wallet.debit(wallet.id, amount, client);
      if (!debitResult) {
        throw new Error('Insufficient balance');
      }

      const withdrawal = await client.query(
        `INSERT INTO withdrawals (wallet_id, bank_name, account_number, account_name, amount, reference, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'pending')
         RETURNING *`,
        [wallet.id, bankName, accountNumber, accountName, amount, reference]
      );

      await Transaction.create({
        senderWalletId: wallet.id,
        receiverWalletId: null,
        amount,
        type: 'withdrawal',
        reference,
        narration: `Withdrawal to ${bankName}`,
        client,
      });
      
      await client.query('COMMIT');

      res.json({
        success: true,
        message: 'Withdrawal request submitted',
        data: {
          withdrawal: {
            id: withdrawal.rows[0].id,
            reference,
            amount,
            bankName,
            accountNumber: accountNumber.slice(-4).padStart(accountNumber.length, '*'),
            accountName,
            status: 'pending',
          },
          wallet: {
            id: wallet.id,
            balance: parseFloat(wallet.balance) - amount,
            currency: wallet.currency,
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

module.exports = { getBalance, getHistory, fundWallet, withdraw };
