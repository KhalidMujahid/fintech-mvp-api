const db = require('../config/db');

class Merchant {
  static async create({ businessName, ownerId, walletId }) {
    const result = await db.query(
      `INSERT INTO merchants (business_name, owner_id, wallet_id, status)
       VALUES ($1, $2, $3, 'active')
       RETURNING *`,
      [businessName, ownerId, walletId]
    );
    return result.rows[0];
  }

  static async findById(id) {
    const result = await db.query(
      'SELECT * FROM merchants WHERE id = $1',
      [id]
    );
    return result.rows[0];
  }

  static async findByOwner(ownerId) {
    const result = await db.query(
      'SELECT * FROM merchants WHERE owner_id = $1',
      [ownerId]
    );
    return result.rows[0];
  }

  static async findByWallet(walletId) {
    const result = await db.query(
      'SELECT * FROM merchants WHERE wallet_id = $1',
      [walletId]
    );
    return result.rows[0];
  }

  static async updateStatus(id, status) {
    const result = await db.query(
      'UPDATE merchants SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
      [status, id]
    );
    return result.rows[0];
  }

  static async getAll(limit = 50, offset = 0) {
    const result = await db.query(
      `SELECT m.*, u.email, u.full_name 
       FROM merchants m
       JOIN users u ON m.owner_id = u.id
       ORDER BY m.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    return result.rows;
  }
}

class PaymentLink {
  static async create({ merchantId, amount, description, reference, expiresAt }) {
    const result = await db.query(
      `INSERT INTO payment_links (merchant_id, amount, description, reference, expires_at)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [merchantId, amount, description, reference, expiresAt]
    );
    return result.rows[0];
  }

  static async findById(id) {
    const result = await db.query(
      'SELECT * FROM payment_links WHERE id = $1',
      [id]
    );
    return result.rows[0];
  }

  static async findByReference(reference) {
    const result = await db.query(
      'SELECT * FROM payment_links WHERE reference = $1',
      [reference]
    );
    return result.rows[0];
  }

  static async findByMerchant(merchantId, limit = 50, offset = 0) {
    const result = await db.query(
      `SELECT * FROM payment_links 
       WHERE merchant_id = $1
       ORDER BY created_at DESC
       LIMIT $2 OFFSET $3`,
      [merchantId, limit, offset]
    );
    return result.rows;
  }

  static async updateStatus(id, status) {
    const result = await db.query(
      'UPDATE payment_links SET status = $1 WHERE id = $2 RETURNING *',
      [status, id]
    );
    return result.rows[0];
  }
}

module.exports = { Merchant, PaymentLink };
