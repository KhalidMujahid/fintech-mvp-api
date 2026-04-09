const db = require('../config/db');

class Withdrawal {
  static async create({
    walletId,
    bankName,
    accountNumber,
    accountName,
    amount,
    reference
  }) {
    const result = await db.query(
      `INSERT INTO withdrawals (wallet_id, bank_name, account_number, account_name, amount, reference)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [walletId, bankName, accountNumber, accountName, amount, reference]
    );
    return result.rows[0];
  }

  static async findById(id) {
    const result = await db.query(
      'SELECT * FROM withdrawals WHERE id = $1',
      [id]
    );
    return result.rows[0];
  }

  static async findByReference(reference) {
    const result = await db.query(
      'SELECT * FROM withdrawals WHERE reference = $1',
      [reference]
    );
    return result.rows[0];
  }

  static async findByWallet(walletId, limit = 50, offset = 0) {
    const result = await db.query(
      `SELECT * FROM withdrawals 
       WHERE wallet_id = $1
       ORDER BY created_at DESC
       LIMIT $2 OFFSET $3`,
      [walletId, limit, offset]
    );
    return result.rows;
  }

  static async findPending(limit = 50, offset = 0) {
    const result = await db.query(
      `SELECT w.*, u.email, u.full_name 
       FROM withdrawals w
       JOIN wallets wlt ON w.wallet_id = wlt.id
       JOIN users u ON wlt.user_id = u.id
       WHERE w.status = 'pending'
       ORDER BY w.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    return result.rows;
  }

  static async updateStatus(id, status) {
    const result = await db.query(
      'UPDATE withdrawals SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
      [status, id]
    );
    return result.rows[0];
  }
}

module.exports = Withdrawal;
