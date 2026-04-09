const db = require('../config/db');

class Wallet {
  static async create(userId) {
    const result = await db.query(
      `INSERT INTO wallets (user_id, balance, currency, status)
       VALUES ($1, 0.00, 'NGN', 'active')
       RETURNING *`,
      [userId]
    );
    return result.rows[0];
  }

  static async findByUserId(userId) {
    const result = await db.query(
      'SELECT * FROM wallets WHERE user_id = $1',
      [userId]
    );
    return result.rows[0];
  }

  static async findById(id) {
    const result = await db.query(
      'SELECT * FROM wallets WHERE id = $1',
      [id]
    );
    return result.rows[0];
  }

  static async getBalance(walletId) {
    const result = await db.query(
      'SELECT balance FROM wallets WHERE id = $1',
      [walletId]
    );
    return result.rows[0]?.balance || 0;
  }

  static async credit(walletId, amount, client = null) {
    const query = 
      'UPDATE wallets SET balance = balance + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND status = $3 RETURNING *';
    const params = [amount, walletId, 'active'];
    
    if (client) {
      const result = await client.query(query, params);
      return result.rows[0];
    }
    
    const result = await db.query(query, params);
    return result.rows[0];
  }

  static async debit(walletId, amount, client = null) {
    const query = 
      'UPDATE wallets SET balance = balance - $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND status = $3 AND balance >= $1 RETURNING *';
    const params = [amount, walletId, 'active'];
    
    if (client) {
      const result = await client.query(query, params);
      return result.rows[0];
    }
    
    const result = await db.query(query, params);
    return result.rows[0];
  }

  static async updateStatus(walletId, status) {
    const result = await db.query(
      'UPDATE wallets SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
      [status, walletId]
    );
    return result.rows[0];
  }
}

module.exports = Wallet;
