const db = require('../config/db');
const { v4: uuidv4 } = require('uuid');

class Transaction {
  static async create({
    senderWalletId,
    receiverWalletId,
    amount,
    type,
    reference,
    narration,
    client = null
  }) {
    const query = 
      `INSERT INTO transactions (sender_wallet_id, receiver_wallet_id, amount, transaction_type, reference, narration)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`;
    const params = [senderWalletId, receiverWalletId, amount, type, reference, narration];
    
    if (client) {
      const result = await client.query(query, params);
      return result.rows[0];
    }
    
    const result = await db.query(query, params);
    return result.rows[0];
  }

  static async findByReference(reference) {
    const result = await db.query(
      'SELECT * FROM transactions WHERE reference = $1',
      [reference]
    );
    return result.rows[0];
  }

  static async findById(id) {
    const result = await db.query(
      'SELECT * FROM transactions WHERE id = $1',
      [id]
    );
    return result.rows[0];
  }

  static async findByWallet(walletId, limit = 50, offset = 0) {
    const result = await db.query(
      `SELECT * FROM transactions 
       WHERE sender_wallet_id = $1 OR receiver_wallet_id = $1
       ORDER BY created_at DESC
       LIMIT $2 OFFSET $3`,
      [walletId, limit, offset]
    );
    return result.rows;
  }

  static async updateStatus(id, status, client = null) {
    const query = 
      'UPDATE transactions SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *';
    const params = [status, id];
    
    if (client) {
      const result = await client.query(query, params);
      return result.rows[0];
    }
    
    const result = await db.query(query, params);
    return result.rows[0];
  }

  static async getTransactionHistory(walletId, filters = {}) {
    let query = 
      `SELECT * FROM transactions 
       WHERE (sender_wallet_id = $1 OR receiver_wallet_id = $1)`;
    const params = [walletId];
    let paramIndex = 2;

    if (filters.type) {
      query += ` AND transaction_type = $${paramIndex}`;
      params.push(filters.type);
      paramIndex++;
    }

    if (filters.status) {
      query += ` AND status = $${paramIndex}`;
      params.push(filters.status);
      paramIndex++;
    }

    if (filters.startDate) {
      query += ` AND created_at >= $${paramIndex}`;
      params.push(filters.startDate);
      paramIndex++;
    }

    if (filters.endDate) {
      query += ` AND created_at <= $${paramIndex}`;
      params.push(filters.endDate);
      paramIndex++;
    }

    query += ` ORDER BY created_at DESC LIMIT $${paramIndex}`;
    params.push(filters.limit || 50);
    paramIndex++;

    query += ` OFFSET $${paramIndex}`;
    params.push(filters.offset || 0);

    const result = await db.query(query, params);
    return result.rows;
  }
}

module.exports = Transaction;
