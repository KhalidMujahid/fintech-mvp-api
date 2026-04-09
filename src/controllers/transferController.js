const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const db = require('../config/db');
const { generateReference } = require('../utils/auth');

async function sendTransfer(req, res, next) {
  try {
    const { recipientId, amount, narration } = req.body;
    const senderWallet = await Wallet.findByUserId(req.user.id);
    
    if (!senderWallet) {
      return res.status(404).json({ success: false, message: 'Sender wallet not found' });
    }

    if (parseFloat(senderWallet.balance) < amount) {
      return res.status(400).json({ success: false, message: 'Insufficient balance' });
    }

    const recipientUser = await User.findById(recipientId);
    if (!recipientUser) {
      return res.status(404).json({ success: false, message: 'Recipient not found' });
    }

    if (recipientId === req.user.id) {
      return res.status(400).json({ success: false, message: 'Cannot transfer to yourself' });
    }

    const receiverWallet = await Wallet.findByUserId(recipientId);
    if (!receiverWallet) {
      return res.status(404).json({ success: false, message: 'Recipient wallet not found' });
    }

    if (receiverWallet.status !== 'active') {
      return res.status(400).json({ success: false, message: 'Recipient wallet is not active' });
    }

    const reference = generateReference();
    const existingTx = await Transaction.findByReference(reference);
    if (existingTx) {
      return res.status(400).json({ success: false, message: 'Transaction already exists' });
    }

    const client = await db.getClient();
    
    try {
      await client.query('BEGIN');
      
      const debitResult = await Wallet.debit(senderWallet.id, amount, client);
      if (!debitResult) {
        throw new Error('Insufficient balance');
      }

      await Wallet.credit(receiverWallet.id, amount, client);

      await Transaction.create({
        senderWalletId: senderWallet.id,
        receiverWalletId: receiverWallet.id,
        amount,
        type: 'transfer',
        reference,
        narration: narration || 'Transfer',
        client,
      });
      
      await client.query('COMMIT');

      const updatedSenderWallet = await Wallet.findById(senderWallet.id);
      const updatedReceiverWallet = await Wallet.findById(receiverWallet.id);

      res.json({
        success: true,
        message: 'Transfer successful',
        data: {
          transaction: {
            reference,
            amount,
            type: 'transfer',
            status: 'completed',
            narration,
            recipient: {
              id: recipientUser.id,
              name: recipientUser.full_name,
            },
          },
          senderWallet: {
            id: updatedSenderWallet.id,
            balance: updatedSenderWallet.balance,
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

async function getTransaction(req, res, next) {
  try {
    const { id } = req.params;
    const wallet = await Wallet.findByUserId(req.user.id);
    
    if (!wallet) {
      return res.status(404).json({ success: false, message: 'Wallet not found' });
    }

    const transaction = await Transaction.findById(id);
    
    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    if (transaction.sender_wallet_id !== wallet.id && transaction.receiver_wallet_id !== wallet.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this transaction' });
    }

    res.json({
      success: true,
      data: transaction,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { sendTransfer, getTransaction };
