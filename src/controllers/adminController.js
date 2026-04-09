const db = require('../config/db');
const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const Withdrawal = require('../models/Withdrawal');
const { Merchant, PaymentLink } = require('../models/Merchant');
const { generateReference } = require('../utils/auth');

async function getPendingDeposits(req, res, next) {
  try {
    const { limit = 50, offset = 0 } = req.query;
    
    const result = await db.query(
      `SELECT t.*, u.email, u.full_name 
       FROM transactions t
       JOIN wallets w ON t.receiver_wallet_id = w.id
       JOIN users u ON w.user_id = u.id
       WHERE t.transaction_type = 'deposit' AND t.status = 'pending'
       ORDER BY t.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    next(error);
  }
}

async function approveDeposit(req, res, next) {
  try {
    const { id } = req.params;
    
    const transaction = await Transaction.findById(id);
    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    if (transaction.transaction_type !== 'deposit') {
      return res.status(400).json({ success: false, message: 'Not a deposit transaction' });
    }

    if (transaction.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Transaction already processed' });
    }

    const client = await db.getClient();
    
    try {
      await client.query('BEGIN');
      
      await Transaction.updateStatus(id, 'completed', client);
      
      await client.query('COMMIT');

      res.json({
        success: true,
        message: 'Deposit approved',
        data: { transactionId: id, status: 'completed' },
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

async function getPendingWithdrawals(req, res, next) {
  try {
    const { limit = 50, offset = 0 } = req.query;
    
    const withdrawals = await Withdrawal.findPending(parseInt(limit), parseInt(offset));

    res.json({
      success: true,
      data: withdrawals,
    });
  } catch (error) {
    next(error);
  }
}

async function approveWithdrawal(req, res, next) {
  try {
    const { id } = req.params;
    
    const withdrawal = await Withdrawal.findById(id);
    if (!withdrawal) {
      return res.status(404).json({ success: false, message: 'Withdrawal not found' });
    }

    if (withdrawal.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Withdrawal already processed' });
    }

    await Withdrawal.updateStatus(id, 'completed');

    res.json({
      success: true,
      message: 'Withdrawal approved',
      data: { withdrawalId: id, status: 'completed' },
    });
  } catch (error) {
    next(error);
  }
}

async function rejectWithdrawal(req, res, next) {
  try {
    const { id } = req.params;
    
    const withdrawal = await Withdrawal.findById(id);
    if (!withdrawal) {
      return res.status(404).json({ success: false, message: 'Withdrawal not found' });
    }

    if (withdrawal.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Withdrawal already processed' });
    }

    const client = await db.getClient();
    
    try {
      await client.query('BEGIN');
      
      await Wallet.credit(withdrawal.wallet_id, withdrawal.amount, client);
      
      await Withdrawal.updateStatus(id, 'rejected');
      
      await client.query('COMMIT');

      res.json({
        success: true,
        message: 'Withdrawal rejected and funds returned',
        data: { withdrawalId: id, status: 'rejected' },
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

async function freezeWallet(req, res, next) {
  try {
    const { userId } = req.params;
    
    const wallet = await Wallet.findByUserId(userId);
    if (!wallet) {
      return res.status(404).json({ success: false, message: 'Wallet not found' });
    }

    if (wallet.status === 'frozen') {
      return res.status(400).json({ success: false, message: 'Wallet already frozen' });
    }

    await Wallet.updateStatus(wallet.id, 'frozen');

    res.json({
      success: true,
      message: 'Wallet frozen',
      data: { walletId: wallet.id, status: 'frozen' },
    });
  } catch (error) {
    next(error);
  }
}

async function unfreezeWallet(req, res, next) {
  try {
    const { userId } = req.params;
    
    const wallet = await Wallet.findByUserId(userId);
    if (!wallet) {
      return res.status(404).json({ success: false, message: 'Wallet not found' });
    }

    if (wallet.status === 'active') {
      return res.status(400).json({ success: false, message: 'Wallet is already active' });
    }

    await Wallet.updateStatus(wallet.id, 'active');

    res.json({
      success: true,
      message: 'Wallet unfrozen',
      data: { walletId: wallet.id, status: 'active' },
    });
  } catch (error) {
    next(error);
  }
}

async function getAllMerchants(req, res, next) {
  try {
    const { limit = 50, offset = 0 } = req.query;
    
    const merchants = await Merchant.getAll(parseInt(limit), parseInt(offset));

    res.json({
      success: true,
      data: merchants,
    });
  } catch (error) {
    next(error);
  }
}

async function getStats(req, res, next) {
  try {
    const result = await db.query(`
      SELECT 
        (SELECT COUNT(*) FROM users) as total_users,
        (SELECT COUNT(*) FROM wallets WHERE balance > 0) as active_wallets,
        (SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE transaction_type IN ('transfer', 'deposit', 'merchant_payment') AND status = 'completed') as total_volume,
        (SELECT COUNT(*) FROM merchants) as total_merchants,
        (SELECT COUNT(*) FROM transactions WHERE status = 'pending') as pending_transactions,
        (SELECT COUNT(*) FROM withdrawals WHERE status = 'pending') as pending_withdrawals
    `);

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getPendingDeposits,
  approveDeposit,
  getPendingWithdrawals,
  approveWithdrawal,
  rejectWithdrawal,
  freezeWallet,
  unfreezeWallet,
  getAllMerchants,
  getStats,
};
